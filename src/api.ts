import { once } from 'node:events';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Cart, type CartLine } from './cart.ts';
import { products } from './catalogue.ts';
import { quote } from './checkout.ts';
import { Notifier, type Send } from './notifier.ts';
import { placeOrder, SlotUnavailableError, type Desk, type Order } from './orders.ts';
import { printReceipts } from './receipts.ts';
import { openSession } from './sessions.ts';
import { isCalendarDate, SlotPlanner, windows, type Slot } from './slots.ts';
import { OutOfStockError, StockReserver } from './stock.ts';

const maxBodyBytes = 64 * 1024;

export interface AppOptions {
  send: Send;
  delayMs?: number;
}

export interface App {
  start(port: number): Promise<number>;
  stop(): Promise<void>;
}

interface Shop {
  desk: Desk;
  orders: Map<string, Order>;
}

interface Reply {
  status: number;
  body: unknown;
}

async function readJson(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > maxBodyBytes) throw new RangeError('Request body too large');
    chunks.push(chunk);
  }
  const body: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (typeof body !== 'object' || body === null) throw new RangeError('Expected a JSON object');
  return body as Record<string, unknown>;
}

function isCartLine(value: unknown): value is CartLine {
  const line = value as Partial<CartLine> | null;
  return typeof line?.sku === 'string' && typeof line.quantity === 'number';
}

function parseLines(value: unknown): CartLine[] {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isCartLine)) {
    throw new RangeError('lines must be a non-empty list of { sku, quantity }');
  }
  const cart = new Cart();
  for (const { sku, quantity } of value) cart.add(sku, quantity);
  return cart.lines();
}

function parseDate(value: unknown): string {
  if (typeof value !== 'string' || !isCalendarDate(value)) {
    throw new RangeError('Expected a date as YYYY-MM-DD');
  }
  return value;
}

function parseSlot(date: unknown, window: unknown): Slot {
  const known = windows.find((candidate) => candidate === window);
  if (!known) throw new RangeError(`window must be one of: ${windows.join(', ')}`);
  return { date: parseDate(date), window: known };
}

function parseCustomerId(value: unknown): string {
  if (typeof value !== 'string' || value === '') {
    throw new RangeError('customerId must be a non-empty string');
  }
  return value;
}

async function receiptsReply(order: Order | undefined): Promise<Reply> {
  if (!order) return { status: 404, body: { error: 'Unknown order' } };
  return { status: 200, body: await printReceipts(order) };
}

async function route(shop: Shop, request: IncomingMessage): Promise<Reply> {
  const { desk, orders } = shop;
  const url = new URL(request.url ?? '/', 'http://localhost');
  switch (`${request.method} ${url.pathname}`) {
    case 'GET /products':
      return { status: 200, body: products };
    case 'GET /slots':
      return { status: 200, body: desk.planner.upcoming(parseDate(url.searchParams.get('from')), 3) };
    case 'POST /quote': {
      const { lines } = await readJson(request);
      return { status: 200, body: quote(parseLines(lines)) };
    }
    case 'POST /orders': {
      const { lines, date, window } = await readJson(request);
      const order = placeOrder(desk, parseLines(lines), parseSlot(date, window));
      orders.set(order.reference, order);
      return { status: 201, body: order };
    }
    case 'GET /receipts':
      return receiptsReply(orders.get(url.searchParams.get('reference') ?? ''));
    case 'POST /sessions': {
      const { customerId } = await readJson(request);
      return { status: 201, body: openSession(parseCustomerId(customerId)) };
    }
    default:
      return { status: 404, body: { error: 'Not found' } };
  }
}

function errorReply(error: unknown): Reply {
  if (error instanceof OutOfStockError || error instanceof SlotUnavailableError) {
    return { status: 409, body: { error: error.message } };
  }
  if (error instanceof RangeError || error instanceof SyntaxError) {
    return { status: 400, body: { error: error.message } };
  }
  console.error('Request failed', error);
  return { status: 500, body: { error: 'Internal error' } };
}

function respond(response: ServerResponse, { status, body }: Reply): void {
  response.writeHead(status, { 'content-type': 'application/json', connection: 'close' });
  response.end(JSON.stringify(body));
}

function openingStock(): StockReserver {
  return new StockReserver(Object.fromEntries(products.map((product) => [product.sku, 20])));
}

export function createApp({ send, delayMs = 200 }: AppOptions): App {
  const desk: Desk = {
    stock: openingStock(),
    planner: new SlotPlanner(10),
    notifier: new Notifier(send, delayMs),
  };
  const shop: Shop = { desk, orders: new Map() };
  const server = createServer((request, response) => {
    route(shop, request)
      .catch(errorReply)
      .then((reply) => respond(response, reply))
      .catch((error: unknown) => {
        console.error('Response failed', error);
        response.destroy();
      });
  });

  return {
    async start(port) {
      server.listen(port);
      await once(server, 'listening');
      return (server.address() as AddressInfo).port;
    },
    async stop() {
      await desk.notifier.flush();
      server.close();
      await once(server, 'close');
    },
  };
}
