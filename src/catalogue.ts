export type TaxClass = 'exempt' | 'reduced' | 'standard';

export interface Product {
  sku: string;
  name: string;
  pricePaise: number;
  taxClass: TaxClass;
}

export const products: readonly Product[] = [
  { sku: 'rice-1kg', name: 'Basmati rice, 1 kg', pricePaise: 14_000, taxClass: 'exempt' },
  { sku: 'atta-5kg', name: 'Wheat flour, 5 kg', pricePaise: 27_500, taxClass: 'exempt' },
  { sku: 'tea-250', name: 'Assam tea, 250 g', pricePaise: 18_000, taxClass: 'reduced' },
  { sku: 'coffee-200', name: 'Filter coffee, 200 g', pricePaise: 24_000, taxClass: 'reduced' },
  { sku: 'ghee-500', name: 'Cow ghee, 500 ml', pricePaise: 36_500, taxClass: 'reduced' },
  { sku: 'soap-1', name: 'Sandal soap', pricePaise: 4_590, taxClass: 'standard' },
  { sku: 'honey-500', name: 'Forest honey, 500 g', pricePaise: 32_550, taxClass: 'standard' },
];

export function findProduct(sku: string): Product {
  const product = products.find((candidate) => candidate.sku === sku);
  if (!product) throw new RangeError(`Unknown product: ${sku}`);
  return product;
}

export function formatRupees(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}
