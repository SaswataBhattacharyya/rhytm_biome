'use client';

import { MicrobeLoading } from '../MicrobeLoading';
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createApiCaller, isDailyError, newCopyKey } from '@rb-lab/shared';
import type { components } from '../../../../packages/api-client/src/schema';
import { useDailySession } from '../DailySession';

type Response = components['schemas']['AdminKitShippingWeightResponse'];
type Attempt = { key: string; body: components['schemas']['AdminKitShippingWeightInput'] };
const api = createApiCaller({ apiBase: process.env.NEXT_PUBLIC_RB_API_BASE ?? '' });

export function ShippingWeight({ path, initial, heading = 'Shipping weight' }: {
  path: string;
  initial?: Response['data'];
  heading?: string;
}) {
  const manager = useDailySession()?.manager;
  const inputId = useId();
  const inFlight = useRef(false);
  const [record, setRecord] = useState<Response['data'] | undefined>(initial);
  const [draft, setDraft] = useState(initial?.weight_grams?.toString() ?? '');
  const [busy, setBusy] = useState(!initial);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState<Attempt>();
  const [stale, setStale] = useState(false);

  const load = useCallback(async (keepDraft = false) => {
    if (!manager || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { data } = await manager.authorized(token => api.call<Response>(token, 'GET', path));
      setRecord(data);
      if (keepDraft) setNotice(data.weight_grams === null ? 'No saved weight. Review your edit before saving.' :
        `Saved weight is ${data.weight_grams} g. Review your edit before saving.`);
      else setDraft(data.weight_grams?.toString() ?? '');
      setStale(false);
    } catch (failure) {
      setError(isDailyError(failure) ? failure.message : 'Could not load the weight. Try reloading it.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [manager, path]);

  useEffect(() => { if (!initial) void load(); }, [initial, load]);

  const weight = draft === '' ? null : Number(draft);
  const valid = weight === null || (/^\d+$/.test(draft) && weight >= 1 && weight <= 100_000);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!manager || !record || inFlight.current || stale || !valid || (!retry && weight === record.weight_grams)) return;
    const request = retry ?? { key: newCopyKey(), body: { base_revision: record.revision, weight_grams: weight } };
    inFlight.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { data } = await manager.authorized(token => api.call<Response>(token, 'PUT', path, request));
      setRecord(data);
      setDraft(data.weight_grams?.toString() ?? '');
      setRetry(undefined);
      setNotice(data.weight_grams === null ? 'Shipping weight cleared.' : `Shipping weight saved at ${data.weight_grams} g.`);
    } catch (failure) {
      const uncertain = !isDailyError(failure) || failure.kind === 'network' || failure.kind === 'unavailable';
      setRetry(uncertain ? request : undefined);
      setStale(isDailyError(failure) && failure.kind === 'conflict');
      setError(uncertain ? 'The server did not confirm the save. Retry the same save to check its result.' :
        isDailyError(failure) ? failure.message : 'Could not save the shipping weight.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="copy-form" aria-labelledby={inputId + '-heading'}>
      <h2 id={inputId + '-heading'}>{heading}</h2>
      {busy && !record ? <MicrobeLoading>Loading shipping weight…</MicrobeLoading> : null}
      {error ? <p role="alert">{error}</p> : null}
      {notice ? <p role="status">{notice}</p> : null}
      {(!record || stale) && error ? (
        <div className="admin-actions">
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => void load(stale)}>
            Reload saved weight
          </button>
        </div>
      ) : null}
      {record ? (
        <form onSubmit={save}>
          <div className="copy-field">
            <label htmlFor={inputId}>Packaged weight (grams)</label>
            <p className="copy-hint" id={inputId + '-hint'}>Include the box and inserts. Enter a whole number from 1 to 100,000, or leave it blank to clear.</p>
            <input id={inputId} type="text" inputMode="numeric" value={draft} aria-describedby={inputId + '-hint'}
              aria-invalid={!valid} disabled={busy || !!retry} onChange={event => setDraft(event.target.value)} />
          </div>
          <div className="admin-actions">
            <button className="btn btn-primary" type="submit" disabled={busy || stale || !valid || (!retry && weight === record.weight_grams)}>
              {busy ? 'Saving…' : retry ? 'Retry the same save' : 'Save shipping weight'}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}

type VariantWeights = components['schemas']['AdminProductShippingWeightsResponse'];

export function ProductShippingWeights({ id }: { id: string }) {
  const manager = useDailySession()?.manager;
  const productPath = '/v1/admin/catalogue/products/' + encodeURIComponent(id);
  const [variants, setVariants] = useState<VariantWeights['data']>();
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!manager) return;
    setError('');
    try {
      const { data } = await manager.authorized(token =>
        api.call<VariantWeights>(token, 'GET', productPath + '/shipping-weights'));
      setVariants(data);
    } catch (failure) {
      setError(isDailyError(failure) ? failure.message : 'Could not load product variants.');
    }
  }, [manager, productPath]);

  useEffect(() => { void load(); }, [load]);

  return (
    <section aria-label="Variant shipping weights">
      {error ? (
        <div className="copy-form">
          <p role="alert">{error}</p>
          <button className="btn btn-secondary" type="button" onClick={() => void load()}>Reload variants</button>
        </div>
      ) : null}
      {!variants && !error ? <MicrobeLoading>Loading variant weights…</MicrobeLoading> : null}
      {variants?.length === 0 ? <p>No variants have been added to this product.</p> : null}
      {variants?.map(variant => (
        <ShippingWeight key={variant.id} initial={variant} heading={`Shipping weight · ${variant.size_label} · ${variant.sku_code}`}
          path={productPath + '/skus/' + encodeURIComponent(variant.id) + '/shipping-weight'} />
      ))}
    </section>
  );
}
