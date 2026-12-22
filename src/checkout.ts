import { priceLine, type CartLine } from './cart.ts';
import type { TaxClass } from './catalogue.ts';
import { bestRule, lineDiscounts } from './discounts.ts';

const taxPercent: Record<TaxClass, number> = { exempt: 0, reduced: 5, standard: 18 };

export interface Quote {
  subtotalPaise: number;
  discountPaise: number;
  discountCode: string | null;
  taxPaise: number;
  totalPaise: number;
}

export function taxOn(amountPaise: number, taxClass: TaxClass): number {
  return Math.round((amountPaise * taxPercent[taxClass]) / 100);
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function quote(cart: readonly CartLine[]): Quote {
  const lines = cart.map(priceLine);
  const amounts = lines.map((line) => line.amountPaise);
  const subtotalPaise = sum(amounts);
  const rule = bestRule(subtotalPaise);
  const discounts = lineDiscounts(amounts, rule?.percent ?? 0);
  const discountPaise = sum(discounts);
  const taxPaise = sum(
    lines.map((line, i) => taxOn(line.amountPaise - (discounts[i] ?? 0), line.taxClass)),
  );
  return {
    subtotalPaise,
    discountPaise,
    discountCode: rule?.code ?? null,
    taxPaise,
    totalPaise: subtotalPaise - discountPaise + taxPaise,
  };
}
