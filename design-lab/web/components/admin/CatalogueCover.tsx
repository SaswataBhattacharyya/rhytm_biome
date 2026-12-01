'use client';

/* eslint-disable @next/next/no-img-element -- private previews use short-lived blob URLs */
import { MicrobeLoading } from '../MicrobeLoading';
import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { createApiCaller, isDailyError, newCopyKey } from '@rb-lab/shared';
import type { components } from '../../../../packages/api-client/src/schema';
import { useDailySession } from '../DailySession';

type Schemas = components['schemas'];
type CoverResponse = Schemas['AdminCatalogueCoverResponse'];
type Request = { key: string; body: Schemas['AdminCatalogueCoverInput'] };
const api = createApiCaller({ apiBase: process.env.NEXT_PUBLIC_RB_API_BASE ?? '' });

export function CatalogueCover({ kind, id }: { kind: 'kits' | 'products'; id: string }) {
  const manager = useDailySession()?.manager;
  const path = '/v1/admin/catalogue/' + kind + '/' + encodeURIComponent(id) + '/cover';
  const field = useId();
  const [record, setRecord] = useState<CoverResponse['data']>();
  const [file, setFile] = useState<File>();
  const [alt, setAlt] = useState('');
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(true);
  const [stale, setStale] = useState(false);
  const [retry, setRetry] = useState<Request>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [picker, setPicker] = useState(0);

  const load = useCallback(async () => {
    if (!manager) return;
    setBusy(true);
    setError('');
    try {
      const { data } = await manager.authorized(token => api.call<CoverResponse>(token, 'GET', path));
      setRecord(data);
      setStale(false);
    } catch (failure) {
      setError(isDailyError(failure) ? failure.message : 'Could not load the cover. Try again.');
      setStale(true);
    } finally {
      setBusy(false);
    }
  }, [manager, path]);

  useEffect(() => { void load(); }, [load]);
  const coverId = record?.cover?.id;
  useEffect(() => {
    setPreview('');
    if (!manager || (!file && !coverId)) return;
    let active = true;
    let url = '';
    const get = async () => {
      if (file) return file;
      const response = await manager.authorized(token => api.send(api.base + path + '/preview', {
        headers: { Authorization: 'Bearer ' + token }, cache: 'no-store',
      }));
      return response.ok ? response.blob() : null;
    };
    void get().then(blob => {
      if (!active || !blob) return;
      url = URL.createObjectURL(blob);
      setPreview(url);
    }).catch(() => undefined);
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file, coverId, manager, path]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!manager || !record || busy || stale) return;
    const action = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
    const removing = action === 'remove';
    if (!retry && !removing && (!file || !alt.trim())) return;
    setBusy(true);
    setNotice('');
    setError('');
    let request = retry;
    try {
      if (!request) {
        let image = null;
        if (!removing && file) {
          const bytes = new Uint8Array(await file.arrayBuffer());
          let binary = '';
          for (let i = 0; i < bytes.length; i += 8192) {
            binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
          }
          image = { base64: btoa(binary), alt_text: alt.trim() };
        }
        request = { key: newCopyKey(), body: { base_revision: record.revision, image } };
      }
      const { data } = await manager.authorized(token => api.call<CoverResponse>(token, 'PUT', path, request));
      setRecord(data);
      setFile(undefined);
      setAlt('');
      setPicker(n => n + 1);
      setRetry(undefined);
      setNotice(data.cover ? 'Cover saved.' : 'Cover removed.');
    } catch (failure) {
      const uncertain = !isDailyError(failure) || failure.kind === 'network' || failure.kind === 'unavailable';
      setRetry(uncertain ? request : undefined);
      setStale(isDailyError(failure) && failure.code === 'REVISION_CONFLICT');
      setError(uncertain && request ? 'The server did not confirm the change. Retry the same request.' :
        isDailyError(failure) ? failure.message : 'Could not read the image. Choose the file again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="copy-form" aria-labelledby={field}>
      <h2 id={field}>Cover image</h2>
      {notice ? <p role="status">{notice}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {stale ? <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void load()}>Reload saved cover</button> : null}
      {!record && busy ? <MicrobeLoading>Loading cover…</MicrobeLoading> : null}
      {record ? (
        <form onSubmit={save}>
          {preview ? <img src={preview} alt={file ? (alt.trim() || 'Selected cover preview') : record.cover?.alt_text ?? ''}
            width={180} height={135} style={{ objectFit: 'contain' }} /> : null}
          {record.cover && !file ? <p className="copy-hint">Saved cover: {record.cover.alt_text}</p> : null}
          <div className="copy-field">
            <label htmlFor={field + '-file'}>Choose a cover image</label>
            <p className="copy-hint" id={field + '-hint'}>JPEG, PNG or WebP, up to 768 KB.</p>
            <input key={picker} id={field + '-file'} type="file" accept="image/jpeg,image/png,image/webp"
              aria-describedby={field + '-hint'} disabled={busy || !!retry}
              onChange={event => {
                const selected = event.target.files?.[0];
                const oversized = !!selected && selected.size > 768 * 1024;
                setFile(oversized ? undefined : selected);
                setNotice('');
                setError(oversized ? 'This file is larger than 768 KB. Choose a smaller image.' : '');
              }} />
          </div>
          <div className="copy-field">
            <label htmlFor={field + '-alt'}>Image description</label>
            <input id={field + '-alt'} value={alt} maxLength={240} disabled={busy || !!retry}
              onChange={event => setAlt(event.target.value)} />
          </div>
          <div className="admin-actions">
            <button className="btn btn-primary" type="submit" disabled={busy || stale || (!retry && (!file || !alt.trim()))}>
              {busy ? 'Working…' : retry ? 'Retry the same change' : 'Save cover'}
            </button>
            {record.cover && !retry ? (
              <button className="btn btn-secondary" type="submit" value="remove" disabled={busy || stale}>Remove cover</button>
            ) : null}
          </div>
        </form>
      ) : null}
    </section>
  );
}
