export interface DiscountRule {
  code: string;
  percent: number;
  minimumPaise: number;
}

export const discountRules: readonly DiscountRule[] = [
  { code: 'BASKET5', percent: 5, minimumPaise: 50_000 },
  { code: 'BASKET10', percent: 10, minimumPaise: 200_000 },
];

export function bestRule(subtotalPaise: number): DiscountRule | undefined {
  return discountRules
    .filter((rule) => subtotalPaise >= rule.minimumPaise)
    .toSorted((a, b) => b.percent - a.percent)[0];
}

export function lineDiscounts(amounts: readonly number[], percent: number): number[] {
  return amounts.map((amount) => Math.round((amount * percent) / 100));
}
