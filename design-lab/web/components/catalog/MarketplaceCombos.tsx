import Link from 'next/link';
import { fromPrice, journeyOrigin, PERSONAS, WELLNESS_PROGRAMMES, type Product, type TestType } from '@rb-lab/shared';
import { resolveJourneyItems } from '../../lib/journeyCatalogue';
import { kitGalleryMedia } from '../../lib/kitGalleryMedia';
import { productGalleryMedia } from '../../lib/productGalleryMedia';
import { CardMedia } from './ProductMedia';

export function MarketplaceCombos({ tests, products }: { tests?: TestType[]; products?: Product[] }) {
  const combos = [...PERSONAS, ...WELLNESS_PROGRAMMES].flatMap((journey) =>
    journey.options.flatMap((option) => {
      const items = resolveJourneyItems(option, tests, products);
      if (!items.kit || items.kit.kit_available === false ||
        items.products.length !== option.productSlugs.length ||
        items.products.some((product) => fromPrice(product) === null)) return [];

      return [{
        key: `${journey.slug}-${option.key}`,
        slug: journey.slug,
        title: option.label ? `${journey.title} · ${option.label}` : journey.title,
        href: journeyOrigin(journey.slug, option.key, 'marketplace-combos')!.href,
        kit: items.kit,
        products: items.products,
      }];
    }),
  );

  return (
    <section className="catalog-section market-combos" aria-labelledby="market-combos">
      <h2 id="market-combos">Combos</h2>
      {combos.length === 0 ? <p>No combos are available right now.</p> : (
        <ul className="product-grid market-grid" aria-label="Kit and product combos">
          {combos.map(({ key, slug, title, href, kit, products }) => (
            <li key={key} data-journey={slug} data-enter="">
              <article className="product-card market-card">
                <Link href={href} className="market-card-media" tabIndex={-1} aria-hidden="true">
                  <CardMedia media={[...kitGalleryMedia(kit.title, kit.media, slug).slice(0, 1), ...products.flatMap(productGalleryMedia)]} title={title} />
                </Link>
                <div className="card-body">
                  <h3 className="row-title">{title}</h3>
                  <p className="row-sub">{[kit.title, ...products.map(({ title }) => title)].join(' + ')}</p>
                  <div className="market-foot">
                    <Link href={href} className="btn btn-secondary" aria-label={`View ${title} combo`}>View combo</Link>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
