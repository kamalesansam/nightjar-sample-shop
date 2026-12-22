import { assertQuantity, type CartLine } from './cart.ts';

export class OutOfStockError extends Error {
  readonly sku: string;

  constructor(sku: string) {
    super(`Not enough stock: ${sku}`);
    this.name = 'OutOfStockError';
    this.sku = sku;
  }
}

export class StockReserver {
  #available: Map<string, number>;
  #held = new Map<string, CartLine[]>();

  constructor(levels: Record<string, number>) {
    this.#available = new Map(Object.entries(levels));
  }

  available(sku: string): number {
    return this.#available.get(sku) ?? 0;
  }

  reserve(orderId: string, lines: readonly CartLine[]): void {
    if (this.#held.has(orderId)) throw new Error(`Order already holds stock: ${orderId}`);
    const wanted = this.#totals(lines);
    for (const [sku, quantity] of wanted) {
      if (quantity > this.available(sku)) throw new OutOfStockError(sku);
    }
    for (const [sku, quantity] of wanted) this.#adjust(sku, -quantity);
    this.#held.set(orderId, Array.from(wanted, ([sku, quantity]) => ({ sku, quantity })));
  }

  release(orderId: string): boolean {
    const lines = this.#held.get(orderId);
    if (!lines) return false;
    for (const { sku, quantity } of lines) this.#adjust(sku, quantity);
    return this.#held.delete(orderId);
  }

  #adjust(sku: string, change: number): void {
    this.#available.set(sku, this.available(sku) + change);
  }

  #totals(lines: readonly CartLine[]): Map<string, number> {
    const totals = new Map<string, number>();
    for (const { sku, quantity } of lines) {
      assertQuantity(quantity);
      totals.set(sku, (totals.get(sku) ?? 0) + quantity);
    }
    return totals;
  }
}
