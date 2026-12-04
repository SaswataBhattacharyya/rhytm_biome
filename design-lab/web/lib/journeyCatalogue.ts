import type { Product, TestType } from '@rb-lab/shared';

export function resolveJourneyItems(
  option: { kit: string; productSlugs: readonly string[] },
  tests: readonly TestType[] = [],
  products: readonly Product[] = [],
) {
  const kits = tests.filter(({ title }) => title.toLowerCase() === option.kit.toLowerCase());
  const selections = option.productSlugs.flatMap((slug) => products.filter((product) => product.slug === slug));
  return { kit: kits.length === 1 ? kits[0] : null, products: selections };
}
