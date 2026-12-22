import { describe, expect, it } from 'vitest';
import { Notifier } from '../src/notifier.ts';
import { newOrderReference, placeOrder, SlotUnavailableError } from '../src/orders.ts';
import { SlotPlanner } from '../src/slots.ts';
import { StockReserver } from '../src/stock.ts';

const slot = { date: '2026-12-28', window: 'morning' } as const;
const lines = [{ sku: 'tea-250', quantity: 2 }];

function openDesk() {
  const messages: string[] = [];
  const notifier = new Notifier(async (batch) => {
    messages.push(...batch);
  }, 60_000);
  return {
    stock: new StockReserver({ 'tea-250': 5 }),
    planner: new SlotPlanner(1),
    notifier,
    messages,
  };
}

describe('orders', () => {
  it('writes references in the shop format', () => {
    expect(newOrderReference()).toMatch(/^NJ-\d{4}$/);
  });

  it('gives every order its own reference', () => {
    const references = Array.from({ length: 20 }, () => newOrderReference());
    expect(new Set(references).size).toBe(references.length);
  });

  it('reserves stock and prices the order', () => {
    const desk = openDesk();
    const order = placeOrder(desk, lines, slot);
    expect(order.totalPaise).toBe(37_800);
    expect(desk.stock.available('tea-250')).toBe(3);
  });

  it('tells the shop about a new order', async () => {
    const desk = openDesk();
    const { reference } = placeOrder(desk, lines, slot);
    await desk.notifier.flush();
    expect(desk.messages).toEqual([`${reference}: ₹378.00 on 2026-12-28`]);
  });

  it('frees the stock when the slot is full', () => {
    const desk = openDesk();
    desk.planner.book(slot);
    expect(() => placeOrder(desk, lines, slot)).toThrow(SlotUnavailableError);
    expect(desk.stock.available('tea-250')).toBe(5);
  });
});
