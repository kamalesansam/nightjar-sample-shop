import { findProduct, type TaxClass } from './catalogue.ts';

export interface CartLine {
  sku: string;
  quantity: number;
}

export interface PricedLine extends CartLine {
  amountPaise: number;
  taxClass: TaxClass;
}

export function assertQuantity(quantity: number): void {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError(`Quantity must be a positive whole number: ${quantity}`);
  }
}

export function priceLine({ sku, quantity }: CartLine): PricedLine {
  assertQuantity(quantity);
  const { pricePaise, taxClass } = findProduct(sku);
  return { sku, quantity, taxClass, amountPaise: pricePaise * quantity };
}

export class Cart {
  #quantities = new Map<string, number>();

  add(sku: string, quantity = 1): void {
    assertQuantity(quantity);
    findProduct(sku);
    this.#quantities.set(sku, (this.#quantities.get(sku) ?? 0) + quantity);
  }

  remove(sku: string): void {
    this.#quantities.delete(sku);
  }

  lines(): CartLine[] {
    return Array.from(this.#quantities, ([sku, quantity]) => ({ sku, quantity }));
  }
}
