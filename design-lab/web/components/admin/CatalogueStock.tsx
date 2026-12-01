'use client';

import { MicrobeLoading } from '../MicrobeLoading';
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createApiCaller, isDailyError, newCopyKey } from '@rb-lab/shared';
import type { components } from '../../../../packages/api-client/src/schema';
import { useDailySession } from '../DailySession';

type Stock = components['schemas']['AdminCatalogueStockItem'];
type Attempt = { key: string; body: components['schemas']['AdminCatalogueStockInput'] };
const api = createApiCaller({ apiBase: process.env.NEXT_PUBLIC_RB_API_BASE ?? '' });

export function CatalogueStock({ kind, id }: { kind: 'kits' | 'products'; id: string }) {
  const manager = useDailySession()?.manager;
  const path = '/v1/admin/catalogue/' + kind + '/' + encodeURIComponent(id) + '/stock';
  const [opened, setOpened] = useState(false);
  const [records, setRecords] = useState<Stock[]>();
  const [error, setError] = useState('');

  const read = useCallback(async () => {
    if (!manager) throw new Error('Staff session unavailable.');
    const { data } = await manager.authorized(token => api.call<{ data: Stock[] }>(token, 'GET', path));
    return data;
  }, [manager, path]);

  const load = useCallback(async () => {
    setError('');
    try {
      setRecords(await read());
    } catch (failure) {
      setError(isDailyError(failure) ? failure.message : 'Could not load stock counts. Try again.');
    }
  }, [read]);

  useEffect(() => { if (opened) void load(); }, [opened, load]);

  return (
    <details className="copy-form" onToggle={event => { if (event.currentTarget.open) setOpened(true); }}>
      <summary>Stock counts</summary>
      {opened ? <p className="copy-hint">Enter the physical count, including zero if there are no units. Counts are for staff during the pilot.</p> : null}
      {opened && !records && !error ? <MicrobeLoading>Loading stock counts…</MicrobeLoading> : null}
      {error ? (
        <>
          <p role="alert">{error}</p>
          <button className="btn btn-secondary" type="button" onClick={() => void load()}>Reload stock counts</button>
        </>
      ) : null}
      {records?.length === 0 ? <p>No variants are available to count.</p> : null}
      {records?.map(record => <StockCount key={record.item_id} initial={record} path={path} read={read} />)}
    </details>
  );
}

function StockCount({ initial, path, read }: { initial: Stock; path: string; read: () => Promise<Stock[]> }) {
  const id = useId();
  const manager = useDailySession()?.manager;
  const pending = useRef(false);
  const [record, setRecord] = useState(initial);
  const [count, setCount] = useState(initial.on_hand?.toString() ?? '');
  const [reason, setReason] = useState('');
  const [retry, setRetry] = useState<Attempt>();
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const onHand = Number(count);
  const validCount = /^\d+$/.test(count) && onHand <= 1_000_000;
  const canSave = validCount && onHand !== record.on_hand && reason.trim().length > 0;

  async function reload() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const current = (await read()).find(item => item.item_id === record.item_id);
      if (!current) {
        setError('This variant is no longer in the catalogue. Return to the list and reopen the record.');
        return;
      }
      setRecord(current);
      setStale(false);
      setStatus('Latest count loaded. Review your entry before saving.');
    } catch (failure) {
      setError(isDailyError(failure) ? failure.message : 'Could not load the latest count. Try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!manager || pending.current || stale || (!retry && !canSave)) return;
    const attempt = retry ?? {
      key: newCopyKey(),
      body: { item_id: record.item_id, base_revision: record.revision, on_hand: onHand, reason: reason.trim() },
    };
    pending.current = true;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const { data } = await manager.authorized(token => api.call<{ data: Stock }>(token, 'PUT', path, attempt));
      setRecord(data);
      setCount(data.on_hand?.toString() ?? '');
      setReason('');
      setRetry(undefined);
      setStatus(`Stock count saved at ${data.on_hand} units.`);
    } catch (failure) {
      const uncertain = !isDailyError(failure) || failure.kind === 'network' || failure.kind === 'unavailable';
      setRetry(uncertain ? attempt : undefined);
      setStale(isDailyError(failure) && failure.code === 'REVISION_CONFLICT');
      setError(uncertain ? 'The server did not confirm the count. Retry the same save to check its result.' :
        isDailyError(failure) ? failure.message : 'Could not save the count.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <form className="copy-form" aria-labelledby={id + '-heading'} onSubmit={save}>
      <h2 id={id + '-heading'}>{record.label}{record.sku_code ? ' · ' + record.sku_code : ''}</h2>
      <p>{record.on_hand === null ? 'Stock not counted yet' : `Saved count: ${record.on_hand} units`}</p>
      {error ? <p role="alert">{error}</p> : null}
      {status ? <p role="status">{status}</p> : null}
      <div className="copy-field">
        <label htmlFor={id + '-count'}>Units on hand</label>
        <p className="copy-hint" id={id + '-range'}>Use a whole number from 0 to 1,000,000.</p>
        <input id={id + '-count'} type="text" inputMode="numeric" aria-describedby={id + '-range'}
          aria-invalid={count !== '' && !validCount} value={count} disabled={busy || !!retry}
          onChange={event => setCount(event.target.value)} />
      </div>
      <div className="copy-field">
        <label htmlFor={id + '-reason'}>Reason for the adjustment</label>
        <input id={id + '-reason'} type="text" maxLength={240} value={reason} disabled={busy || !!retry}
          onChange={event => setReason(event.target.value)} />
      </div>
      <div className="admin-actions">
        {stale ? (
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => void reload()}>Load latest count</button>
        ) : (
          <button className="btn btn-primary" type="submit" disabled={busy || (!retry && !canSave)}>
            {busy ? 'Saving…' : retry ? 'Retry the same save' : 'Save stock count'}
          </button>
        )}
      </div>
    </form>
  );
}
