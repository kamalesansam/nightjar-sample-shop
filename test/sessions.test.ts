import { describe, expect, it } from 'vitest';
import { createApp } from '../src/api.ts';
import { openSession, sessionSeconds } from '../src/sessions.ts';

function currentSecond(): number {
  return Math.floor(Date.now() / 1000);
}

describe('cart sessions', () => {
  it('opens a session for the customer', () => {
    const before = currentSecond();
    const session = openSession('cust-17');
    expect(session.customerId).toBe('cust-17');
    expect(session.openedAt).toBeGreaterThanOrEqual(before);
    expect(session.openedAt).toBeLessThanOrEqual(currentSecond());
  });

  it('gives every session its own token', () => {
    const first = openSession('cust-17').token;
    expect(first).toMatch(/^[\w-]{32}$/);
    expect(openSession('cust-17').token).not.toBe(first);
  });

  it('lasts exactly thirty minutes', () => {
    const { openedAt, expiresAt } = openSession('cust-17');
    expect(expiresAt - openedAt).toBe(sessionSeconds);
  });

  it('is opened over the API', async () => {
    const app = createApp({ send: async () => {} });
    const url = `http://localhost:${await app.start(0)}/sessions`;
    try {
      const opened = await fetch(url, { method: 'POST', body: '{"customerId":"cust-17"}' });
      expect(opened.status).toBe(201);
      expect(await opened.json()).toMatchObject({ customerId: 'cust-17' });
      expect((await fetch(url, { method: 'POST', body: '{}' })).status).toBe(400);
    } finally {
      await app.stop();
    }
  });
});
