import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { findJourney, INTIMATE_INDIVIDUAL_REDIRECT, isRetiredIntimateIndividual, journeyOrigin, YEARLY_KIT_COUNT } from '@rb-lab/shared';
import { BackLink } from '../../../components/BackLink';
import { CatalogShell } from '../../../components/catalog/CatalogShell';
import { JourneyItemOffer } from '../../../components/catalog/JourneyItemOffer';
import { JourneyGallery } from '../../../components/catalog/JourneyGallery';
import { JOURNEY_COPY, OFFER_COPY } from '../../../components/catalog/journeyCopy';
import { readProducts, readTests } from '../../../lib/serverCatalogue';
import { PRIVATE_METADATA } from '../../../lib/seo';
import { kitGalleryMedia } from '../../../lib/kitGalleryMedia';
import { productGalleryMedia } from '../../../lib/productGalleryMedia';
import { resolveJourneyItems } from '../../../lib/journeyCatalogue';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ option?: string | string[]; from?: string | string[] }>;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return { ...PRIVATE_METADATA, title: findJourney(slug)?.journey.title ?? 'Journey unavailable' };
}

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, { option, from: source }] = await Promise.all([params, searchParams]);
  // Intimate Health is couples-only; old Individual links open Vaginal Wellness.
  if (isRetiredIntimateIndividual(slug, option)) {
    redirect(`/journeys/${INTIMATE_INDIVIDUAL_REDIRECT.slug}?from=${INTIMATE_INDIVIDUAL_REDIRECT.from}`);
  }
  const entry = findJourney(slug);
  if (!entry) notFound();

  const { journey, kind } = entry;
  const selected = journey.options.find(({ key }) => key === option) ?? journey.options[0];
  const [tests, catalogueProducts] = await Promise.all([readTests(), readProducts()]);
  const { kit, products } = resolveJourneyItems(selected, tests, catalogueProducts);
  const fromMarketplace = source === 'marketplace-combos';
  const origin = journeyOrigin(slug, selected.key, source)!;
  const kitHref = kit ? `/tests/${kit.id}${origin.query}` : null;
  const productItems = products.map((product) => ({
    product,
    title: product.title,
    href: `/products/${product.slug}${origin.query}`,
    media: productGalleryMedia(product),
  }));
  const copy = JOURNEY_COPY[slug];
  const couples = selected.key === 'couples';

  return (
    <CatalogShell>
      {fromMarketplace ? <BackLink href="/marketplace?category=combos">Back to Marketplace</BackLink> :
      <BackLink href={kind === 'persona' ? '/journeys#personas' : '/journeys#wellness'}>{kind === 'persona' ? 'Our Solutions' : 'All wellness programs'}</BackLink>}
      <h1>{journey.title}</h1>
      {slug === 'scalp-health' ? (
        <p className="soon-note"><span className="soon-badge">Coming soon</span> Shown for review. The purchase options below still work.</p>
      ) : null}
      <p className="lede">{journey.description}</p>
      {source === INTIMATE_INDIVIDUAL_REDIRECT.from && slug === INTIMATE_INDIVIDUAL_REDIRECT.slug ? (
        <p className="soon-note" role="status">{INTIMATE_INDIVIDUAL_REDIRECT.note}</p>
      ) : null}
      {journey.options.length > 1 && (
        <nav aria-label="Testing options" className="journey-actions">
          {journey.options.map((choice) => (
            <Link
              key={choice.key}
              href={journeyOrigin(slug, choice.key, source)!.href}
              aria-current={choice === selected ? 'page' : undefined}
              className={`btn ${choice === selected ? 'btn-primary' : 'btn-secondary'}`}
            >
              {choice.label}
            </Link>
          ))}
        </nav>
      )}
      <div className="journey-detail-head" data-journey={slug}>
        <JourneyGallery key={selected.key} kitTitle={kit?.title ?? selected.kit} kitHref={kitHref}
          media={kit ? kitGalleryMedia(kit.title, kit.media, slug) : undefined}
          products={productItems} hasProductOnly={kind === 'persona'} />
        <section className="journey-detail-overview" aria-labelledby="journey-overview">
          <h2 id="journey-overview">About this journey</h2>
          {copy?.about ? <p>{copy.about}</p> : null}
          {copy?.start.length ? (
            <>
              <h3 className="journey-start-title">Getting started</h3>
              <ol className="journey-start">
                {copy.start.map((line) => <li key={line}>{line}</li>)}
              </ol>
            </>
          ) : null}
          <Link className="editorial-link" href="/how-it-works"><span>How testing and results work</span></Link>
        </section>
      </div>
      <section className="journey-section" aria-labelledby="journey-offers">
        <h2 id="journey-offers">Purchase options</h2>
        <ul className="test-grid journey-offers" data-journey={slug}>
          <li className="test-card journey-card">
            <div className="tc-body">
              <h3 className="tc-title">Kit</h3>
              <span className="offer-item">{kit?.title ?? selected.kit}</span>
              <p className="offer-get">{OFFER_COPY.kit.get(kit?.specimen_type?.trim() || null)}</p>
              <p className="offer-next">{couples ? OFFER_COPY.kit.nextCouples : OFFER_COPY.kit.next}</p>
              {kit && kitHref && kit.kit_available !== false
                ? <JourneyItemOffer key={kit.id} item={{ kind: 'test', subject_id: kit.id, title: kit.title }}
                    price={kit.price_paise} href={kitHref} returnTo={origin.href} />
                : kitHref && <Link className="editorial-link" href={kitHref}><span>View kit</span></Link>}
            </div>
          </li>
          {kind === 'persona' && productItems.map(({ product, href }) => {
            const available = product.skus.filter((sku) => sku.available);
            const only = available.length === 1 ? available[0] : null;
            return (
              <li key={product.id} className="test-card journey-card">
                <div className="tc-body">
                  <h3 className="tc-title">Product</h3>
                  <span className="offer-item">{product.title}</span>
                  {product.description?.trim() && <p className="offer-get">{product.description}</p>}
                  <p className="offer-next">{OFFER_COPY.product.next}</p>
                  {only?.available
                    ? <JourneyItemOffer item={{ kind: 'sku', subject_id: only.id, title: product.title }}
                        price={only.price_paise} href={href} returnTo={origin.href} />
                    : <Link className="editorial-link" href={href}><span>View product</span></Link>}
                </div>
              </li>
            );
          })}
          <li className="test-card journey-card" data-featured>
            <div className="tc-body">
              <h3 className="tc-title">Kit + product combo</h3>
              <p className="offer-get">{OFFER_COPY.combo.get}</p>
              {kitHref
                ? <Link className="editorial-link" href={kitHref}><span>{kit?.title}</span></Link>
                : <span>{selected.kit}</span>}
              {productItems.map(({ href, title }) => (
                <Link key={href} className="editorial-link" href={href}><span>{title}</span></Link>
              ))}
              <p className="offer-next">{OFFER_COPY.combo.next}</p>
            </div>
          </li>
          <li className="test-card journey-card">
            <div className="tc-body">
              <h3 className="tc-title">Yearly subscription</h3>
              <p className="offer-get">{OFFER_COPY.yearly.get(YEARLY_KIT_COUNT)}</p>
              <p className="offer-next">{OFFER_COPY.yearly.next}</p>
            </div>
          </li>
        </ul>
      </section>
      <p><Link className="editorial-link" href="/marketplace"><span>Browse Marketplace</span></Link></p>
    </CatalogShell>
  );
}
