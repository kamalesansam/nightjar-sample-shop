import { pbkdf2 } from 'node:crypto';
import { promisify } from 'node:util';
import { formatRupees } from './catalogue.ts';
import type { Order } from './orders.ts';

const derive = promisify(pbkdf2);
const checkRounds = 440_000;
const copies = ['customer', 'shop'] as const;
type Copy = (typeof copies)[number];

function minuteStamp(time: Date): string {
  return time.toISOString().slice(0, 16).replace('T', ' ');
}

async function checkCode(text: string, reference: string): Promise<string> {
  const key = await derive(text, reference, checkRounds, 8, 'sha512');
  return key.toString('hex');
}

async function renderReceipt(order: Order, copy: Copy, printedAt: Date): Promise<string> {
  const { reference, slot } = order;
  const text = [
    `Nightjar sample shop, ${copy} copy`,
    `Order ${reference}`,
    `Printed ${minuteStamp(printedAt)} UTC`,
    `Delivery ${slot.date}, ${slot.window}`,
    `Subtotal ${formatRupees(order.subtotalPaise)}`,
    `Discount ${formatRupees(order.discountPaise)}`,
    `Tax ${formatRupees(order.taxPaise)}`,
    `Total ${formatRupees(order.totalPaise)}`,
  ].join('\n');
  return `${text}\nCheck ${await checkCode(text, reference)}`;
}

export async function printReceipts(order: Order): Promise<string[]> {
  const printedAt = new Date();
  const receipts: string[] = [];
  for (const copy of copies) receipts.push(await renderReceipt(order, copy, printedAt));
  return receipts;
}
