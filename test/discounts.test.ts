import { describe, expect, it } from 'vitest';
import { priceLine, type CartLine } from '../src/cart.ts';
import { products } from '../src/catalogue.ts';
import { quote } from '../src/checkout.ts';
import { bestRule, lineDiscounts } from '../src/discounts.ts';

function randomInt(max: number): number {
  return Math.floor(Math.random() * max);
}

function randomCart(): CartLine[] {
  const shelf = [...products];
  return Array.from({ length: 1 + randomInt(4) }, () => {
    const [product] = shelf.splice(randomInt(shelf.length), 1);
    return { sku: product!.sku, quantity: 1 + randomInt(4) };
  });
}

describe('discounts', () => {
  it('gives nothing below the first threshold', () => {
    expect(bestRule(49_999)).toBeUndefined();
  });

  it('gives five percent from five hundred rupees', () => {
    expect(bestRule(50_000)?.code).toBe('BASKET5');
  });

  it('prefers the larger discount once it applies', () => {
    expect(bestRule(200_000)?.code).toBe('BASKET10');
  });

  it('splits a discount across lines', () => {
    expect(lineDiscounts([20_000, 40_000], 5)).toEqual([1_000, 2_000]);
  });

  it('applies the discount before tax', () => {
    const result = quote([{ sku: 'coffee-200', quantity: 3 }]);
    expect(result.discountPaise).toBe(3_600);
    expect(result.taxPaise).toBe(3_420);
    expect(result.totalPaise).toBe(71_820);
  });

  it('takes the advertised percentage off any cart', () => {
    for (let round = 0; round < 3; round += 1) {
      const amounts = randomCart().map((line) => priceLine(line).amountPaise);
      const subtotal = amounts.reduce((total, amount) => total + amount, 0);
      const discount = lineDiscounts(amounts, 5).reduce((total, amount) => total + amount, 0);
      expect(discount).toBe(Math.round((subtotal * 5) / 100));
    }
  });
});
