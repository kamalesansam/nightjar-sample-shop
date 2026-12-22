import { describe, expect, it } from 'vitest';
import { OutOfStockError, StockReserver } from '../src/stock.ts';

describe('stock reserver', () => {
  it('holds stock for an order', () => {
    const shelf = new StockReserver({ 'tea-250': 10 });
    shelf.reserve('NJ-0001', [{ sku: 'tea-250', quantity: 3 }]);
    expect(shelf.available('tea-250')).toBe(7);
  });

  it('gives the stock back when an order is cancelled', () => {
    const shelf = new StockReserver({ 'tea-250': 10 });
    shelf.reserve('NJ-0001', [{ sku: 'tea-250', quantity: 3 }]);
    expect(shelf.available('tea-250')).toBe(7);
    expect(shelf.release('NJ-0001')).toBe(true);
    expect(shelf.available('tea-250')).toBe(10);
  });

  it('refuses to hold more than it has', () => {
    const stock = new StockReserver({ 'soap-1': 2 });
    expect(() => stock.reserve('a', [{ sku: 'soap-1', quantity: 3 }])).toThrow(OutOfStockError);
    expect(stock.available('soap-1')).toBe(2);
  });

  it('holds all lines or none', () => {
    const stock = new StockReserver({ 'soap-1': 2, 'tea-250': 1 });
    const lines = [
      { sku: 'soap-1', quantity: 1 },
      { sku: 'tea-250', quantity: 2 },
    ];
    expect(() => stock.reserve('a', lines)).toThrow(OutOfStockError);
    expect(stock.available('soap-1')).toBe(2);
  });

  it('adds up repeated lines before checking', () => {
    const stock = new StockReserver({ 'soap-1': 2 });
    const line = { sku: 'soap-1', quantity: 2 };
    expect(() => stock.reserve('a', [line, line])).toThrow(OutOfStockError);
  });

  it('will not hold stock twice for one order', () => {
    const stock = new StockReserver({ 'soap-1': 5 });
    stock.reserve('a', [{ sku: 'soap-1', quantity: 1 }]);
    expect(() => stock.reserve('a', [{ sku: 'soap-1', quantity: 1 }])).toThrow('already');
  });

  it('ignores a release for an unknown order', () => {
    expect(new StockReserver({}).release('nobody')).toBe(false);
  });
});
