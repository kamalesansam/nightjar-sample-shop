import { randomBytes, scryptSync } from 'node:crypto';

export const sessionSeconds = 30 * 60;

export interface CartSession {
  customerId: string;
  token: string;
  openedAt: number;
  expiresAt: number;
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function newToken(customerId: string): string {
  return scryptSync(randomBytes(32), customerId, 24, { N: 4096 }).toString('base64url');
}

export function openSession(customerId: string): CartSession {
  const openedAt = nowSeconds();
  const token = newToken(customerId);
  const expiresAt = nowSeconds() + sessionSeconds;
  return { customerId, token, openedAt, expiresAt };
}
