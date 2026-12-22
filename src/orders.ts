import { randomInt } from 'node:crypto';
import type { CartLine } from './cart.ts';
import { formatRupees } from './catalogue.ts';
import { quote, type Quote } from './checkout.ts';
import type { Notifier } from './notifier.ts';
import type { Slot, SlotPlanner } from './slots.ts';
import type { StockReserver } from './stock.ts';

export class SlotUnavailableError extends Error {
  constructor({ date, window }: Slot) {
    super(`No delivery on ${date} (${window})`);
    this.name = 'SlotUnavailableError';
  }
}

export interface Order extends Quote {
  reference: string;
  slot: Slot;
}

export interface Desk {
  stock: StockReserver;
  planner: SlotPlanner;
  notifier: Notifier;
}

const issuedReferences = new Set<string>();

export function newOrderReference(): string {
  if (issuedReferences.size >= 10_000) {
    throw new Error('All order references have been issued');
  }
  let reference: string;
  do {
    reference = `NJ-${String(randomInt(10_000)).padStart(4, '0')}`;
  } while (issuedReferences.has(reference));
  issuedReferences.add(reference);
  return reference;
}

export function placeOrder(desk: Desk, lines: readonly CartLine[], slot: Slot): Order {
  const priced = quote(lines);
  const reference = newOrderReference();
  desk.stock.reserve(reference, lines);
  if (!desk.planner.book(slot)) {
    desk.stock.release(reference);
    throw new SlotUnavailableError(slot);
  }
  desk.notifier.notify(`${reference}: ${formatRupees(priced.totalPaise)} on ${slot.date}`);
  return { ...priced, reference, slot };
}
