/**
 * Product detail (Relay 07): manual gallery or brand fallback, price for the
 * selected available size, readable unavailable size, purchase note, optional
 * description (key product.description); Relay 09 adds Add to cart for the
 * selected size. Android Back returns to Explore → Products.
 */
import { MicrobeLoading } from '../../../src/components/MicrobeLoading';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { FAMILY_LABEL, defaultSku, formatINR, productDetailSections, skuLabel, spokenINR, visibleSections } from '@rb-lab/shared';
import { AddToCart, useScreenIntent } from '../../../src/components/cart';
import { GuideLink } from '../../../src/components/guide';
import { BackRow, PreviewLabel, ProductGallery, PurchaseNote, ReadError, SizePicker, useSelectedSku } from '../../../src/components/catalog';
import { productGalleryMedia } from '../../../src/data/marketMedia';
import { Banner, Card, Screen, Txt } from '../../../src/components/ui';
import { useCatalog, useCatalogRead } from '../../../src/data/CatalogProvider';

export default function ProductDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { hidden } = useCatalog();
  const [state, retry] = useCatalogRead((s) => s.getProduct(String(slug ?? '')), `product:${slug}`);
  const product = state.s === 'ok' ? state.data : null;
  const path = `/catalog/product/${String(slug ?? '')}`;
  const [intent, clearIntent] = useScreenIntent(path, (i) => i.item.kind === 'sku' && !!product?.skus.some((x) => x.id === i.item.subject_id));
  // A size chosen before sign-in comes back selected (confirmed once).
  const [restoredId, setRestoredId] = useState<string | null>(null);
  const savedId = intent && product?.skus.find((x) => x.id === intent.item.subject_id && x.available)?.id;
  useEffect(() => {
    if (savedId) setRestoredId(savedId);
  }, [savedId]);
  const [sku, setSku] = useSelectedSku(product?.skus, restoredId ?? (product ? defaultSku(product)?.id ?? null : null));
  return (
    <Screen header={false}>
      <BackRow label="Products" />
      {state.s === 'loading' ? (
        <MicrobeLoading size="large">Loading product…</MicrobeLoading>
      ) : null}
      {state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="this product" /> : null}
      {state.s === 'ok' && !product ? <Banner title="This product isn’t available" body="It may have been removed or isn’t published yet." /> : null}
      {product ? (
        <>
          <ProductGallery media={productGalleryMedia(product)} title={product.title} />
          <View style={{ gap: 6 }}>
            <Txt variant="label" tone="secondary">
              {product.category ? `${FAMILY_LABEL[product.category]} · Product` : 'Product'}
            </Txt>
            <Txt variant="display" accessibilityRole="header">
              {product.title}
            </Txt>
            <PreviewLabel />
            <Txt
              variant="title"
              accessibilityLiveRegion="polite"
              accessibilityLabel={sku?.available ? `Price ${spokenINR(sku.price_paise)} for ${skuLabel(sku)}` : 'Selected size unavailable'}
            >
              {sku?.available ? formatINR(sku.price_paise) : 'Unavailable'}
            </Txt>
          </View>
          {product.skus.length ? <SizePicker skus={product.skus} value={sku?.id ?? null} onChange={setSku} /> : null}
          <AddToCart
            item={sku?.available ? { kind: 'sku', subject_id: sku.id, title: product.title, option_label: sku.size_label } : null}
            unavailableReason={product.skus.some((x) => x.available) ? 'This size is unavailable. Choose another size.' : 'No sizes are available right now.'}
            returnTo={path}
            intent={intent}
            clearIntent={clearIntent}
          />
          <PurchaseNote />
          <GuideLink />
          {visibleSections(productDetailSections(product), hidden).map((sec) => (
            <Card key={sec.id}>
              <Txt variant="heading" accessibilityRole="header">
                {sec.title}
              </Txt>
              {sec.body ? <Txt>{sec.body}</Txt> : null}
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
