import { describe, expect, it } from 'vitest';
import { createApp } from '../src/api.ts';
import type { Order } from '../src/orders.ts';
import { printReceipts } from '../src/receipts.ts';

const order: Order = {
  reference: 'NJ-0042',
  slot: { date: '2026-12-28', window: 'morning' },
  subtotalPaise: 36_000,
  discountPaise: 0,
  discountCode: null,
  taxPaise: 1_800,
  totalPaise: 37_800,
};

function stampOf(receipt: string | undefined): string | undefined {
  return receipt?.match(/^Printed (.+) UTC$/m)?.[1];
}

function currentMinute(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

describe('receipts', () => {
  it('prints a copy for the customer and one for the shop', async () => {
    const [customer, shop, ...rest] = await printReceipts(order);
    expect(customer).toContain('customer copy');
    expect(shop).toContain('shop copy');
    expect(rest).toEqual([]);
  });

  it('shows the order, the delivery and the total', async () => {
    const [receipt] = await printReceipts(order);
    expect(receipt).toContain('Order NJ-0042');
    expect(receipt).toContain('Delivery 2026-12-28, morning');
    expect(receipt).toContain('Total ₹378.00');
  });

  it('stamps a receipt with the time of printing', async () => {
    const before = currentMinute();
    const [receipt] = await printReceipts(order);
    const stamp = stampOf(receipt) ?? '';
    expect(stamp >= before && stamp <= currentMinute()).toBe(true);
  });

  it('gives both copies of a batch the same stamp', async () => {
    const [customer, shop] = await printReceipts(order);
    expect(stampOf(shop)).toBe(stampOf(customer));
  });

  it('prints the receipts of a placed order over the API', async () => {
    const app = createApp({ send: async () => {} });
    const base = `http://localhost:${await app.start(0)}`;
    try {
      const placed = await fetch(`${base}/orders`, {
        method: 'POST',
        body: JSON.stringify({ lines: [{ sku: 'tea-250', quantity: 2 }], ...order.slot }),
      });
      const { reference } = (await placed.json()) as Order;
      const printed = await fetch(`${base}/receipts?reference=${reference}`);
      expect(await printed.json()).toHaveLength(2);
      expect((await fetch(`${base}/receipts?reference=none`)).status).toBe(404);
    } finally {
      await app.stop();
    }
  });
});
