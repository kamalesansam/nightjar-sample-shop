import { describe, expect, it } from 'vitest';
import { Cart, priceLine } from '../src/cart.ts';
import { quote } from '../src/checkout.ts';

describe('cart', () => {
  it('adds quantities of the same product together', () => {
    const cart = new Cart();
    cart.add('tea-250');
    cart.add('tea-250', 2);
    expect(cart.lines()).toEqual([{ sku: 'tea-250', quantity: 3 }]);
  });

  it('removes a product', () => {
    const cart = new Cart();
    cart.add('tea-250');
    cart.add('soap-1');
    cart.remove('tea-250');
    expect(cart.lines()).toEqual([{ sku: 'soap-1', quantity: 1 }]);
  });

  it('refuses a quantity that is not a positive whole number', () => {
    const cart = new Cart();
    expect(() => cart.add('tea-250', 0)).toThrow(RangeError);
    expect(() => cart.add('tea-250', 1.5)).toThrow(RangeError);
  });

  it('prices a line from the catalogue', () => {
    expect(priceLine({ sku: 'rice-1kg', quantity: 2 }).amountPaise).toBe(28_000);
  });

  it('charges tax by product class', () => {
    const result = quote([
      { sku: 'rice-1kg', quantity: 1 },
      { sku: 'tea-250', quantity: 1 },
    ]);
    expect(result.taxPaise).toBe(900);
    expect(result.totalPaise).toBe(32_900);
  });
});
