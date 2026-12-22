import { setTimeout as sleep } from 'node:timers/promises';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/api.ts';

const PORT = 47_613;

async function withApp(check: (base: string) => Promise<void>): Promise<void> {
  const app = createApp({ send: async () => {} });
  const port = await app.start(0);
  try {
    await check(`http://localhost:${port}`);
  } finally {
    await app.stop();
  }
}

function post(url: string, body: unknown): Promise<Response> {
  return fetch(url, { method: 'POST', body: JSON.stringify(body) });
}

describe('api', () => {
  it('lists the products', async () => {
    const app = createApp({ send: async () => {} });
    await app.start(PORT);
    const response = await fetch(`http://localhost:${PORT}/products`);
    expect(response.status).toBe(200);
    expect(await response.json()).toHaveLength(7);
    await app.stop();
  });

  it('quotes a cart', async () => {
    await withApp(async (base) => {
      const response = await post(`${base}/quote`, { lines: [{ sku: 'tea-250', quantity: 1 }] });
      expect(await response.json()).toMatchObject({ totalPaise: 18_900 });
    });
  });

  it('offers slots after a date', async () => {
    await withApp(async (base) => {
      const response = await fetch(`${base}/slots?from=2026-12-26`);
      expect(await response.json()).toContainEqual({ date: '2026-12-28', window: 'morning' });
    });
  });

  it('rejects a bad request', async () => {
    await withApp(async (base) => {
      expect((await post(`${base}/quote`, { lines: [] })).status).toBe(400);
      expect((await fetch(`${base}/slots?from=soon`)).status).toBe(400);
      expect((await fetch(`${base}/quote`, { method: 'POST', body: '{' })).status).toBe(400);
    });
  });

  it('reports a conflict when stock runs out', async () => {
    await withApp(async (base) => {
      const response = await post(`${base}/orders`, {
        lines: [{ sku: 'tea-250', quantity: 21 }],
        date: '2026-12-28',
        window: 'morning',
      });
      expect(response.status).toBe(409);
    });
  });

  it('answers 404 for an unknown path', async () => {
    await withApp(async (base) => {
      expect((await fetch(`${base}/basket`)).status).toBe(404);
    });
  });

  it('accepts an order', async () => {
    const app = createApp({ send: () => sleep(50) });
    await app.start(PORT);
    const response = await post(`http://localhost:${PORT}/orders`, {
      lines: [{ sku: 'tea-250', quantity: 2 }],
      date: '2026-12-28',
      window: 'evening',
    });
    expect(response.status).toBe(201);
    await app.stop();
  });
});
