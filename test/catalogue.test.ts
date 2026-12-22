import { describe, expect, it } from 'vitest';
import { findProduct, formatRupees, products } from '../src/catalogue.ts';

describe('catalogue', () => {
  it('finds a product by sku', () => {
    expect(findProduct('tea-250').pricePaise).toBe(18_000);
  });

  it('rejects an unknown sku', () => {
    expect(() => findProduct('caviar')).toThrow('Unknown product');
  });

  it('keeps every price as a positive whole number of paise', () => {
    for (const { pricePaise } of products) {
      expect(Number.isInteger(pricePaise)).toBe(true);
      expect(pricePaise).toBeGreaterThan(0);
    }
  });

  it('has no duplicate skus', () => {
    expect(new Set(products.map((product) => product.sku)).size).toBe(products.length);
  });

  it('formats paise as rupees', () => {
    expect(formatRupees(4_590)).toBe('₹45.90');
    expect(formatRupees(100)).toBe('₹1.00');
  });
});
