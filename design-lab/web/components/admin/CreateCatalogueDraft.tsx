'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import {
  COPY_DESCRIPTION_MAX, COPY_TITLE_MAX, FAMILY_LABEL, REPORT_FAMILIES,
  copyEditorHref, createCatalogueDraft, isDailyError, newCopyKey,
  normaliseCopyText, validateCopy,
  type CatalogueDraftInput, type CopyRecord, type InventoryFilters,
} from '@rb-lab/shared';
import { useDailySession } from '../DailySession';

type Attempt = { input: CatalogueDraftInput; key: string };

export function CreateCatalogueDraft({ kind, filters, onCreated }: {
  kind: 'tests' | 'products';
  filters: InventoryFilters;
  onCreated: () => void;
}) {
  const daily = useDailySession();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState<Attempt | null>(null);
  const [created, setCreated] = useState<CopyRecord | null>(null);
  const [message, setMessage] = useState('');
  const busy = useRef(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const test = kind === 'tests';
  const name = test ? 'test' : 'product';

  async function save(attempt: Attempt) {
    const manager = daily?.manager;
    const apiBase = process.env.NEXT_PUBLIC_RB_API_BASE;
    const userId = manager?.state.session?.userId;
    if (busy.current || !manager || !apiBase || !userId) return;
    busy.current = true;
    setSaving(true);
    setMessage('');
    try {
      const result = await manager.authorized(token => createCatalogueDraft(apiBase, token, attempt.input, attempt.key));
      if (manager.state.session?.userId !== userId) return;
      setCreated(result);
      setRetry(null);
      onCreated();
    } catch (error) {
      if (manager.state.session?.userId !== userId) return;
      const known = isDailyError(error) && error.status >= 400 && error.status < 500 && error.status !== 408;
      setRetry(known ? null : attempt);
      setMessage(isDailyError(error) && error.code === 'CATALOGUE_ID_IN_USE'
        ? 'This product URL is already in use. Choose a different URL name.'
        : known ? 'The draft could not be saved. Check your details and staff access.'
        : 'The save could not be confirmed. Retry the same request to check the result.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (retry) return;
    const form = new FormData(event.currentTarget);
    const value = (key: string) => normaliseCopyText(String(form.get(key) ?? ''));
    const copy = { title: value('title'), description: value('description') };
    if (!validateCopy(copy).ok) {
      setMessage('Enter a title and check the text length.');
      return;
    }
    const base = { ...copy, price_paise: Math.round(Number(value('price')) * 100) };
    const domain = REPORT_FAMILIES.find(family => family === value('domain'));
    if (test && !domain) {
      setMessage('Choose a report type.');
      return;
    }
    const input = domain
      ? { ...base, domain, specimen_type: value('specimen'), eligibility_summary: value('eligibility') }
      : { ...base, slug: value('slug'), format: value('format'), size_label: value('size') };
    void save({ input, key: newCopyKey() });
  }

  function close() {
    setOpen(false);
    setCreated(null);
    setMessage('');
    requestAnimationFrame(() => toggle.current?.focus());
  }

  return (
    <section aria-label={`Create a ${name}`}>
      {!open ? (
        <button ref={toggle} type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>New {name}</button>
      ) : created ? (
        <div className="copy-form">
          <p role="status">{test ? 'Test and linked kit saved as unpublished.' : 'Product saved as unpublished.'}</p>
          <div className="admin-actions">
            <Link href={copyEditorHref(kind, created.id, filters)}>Open {name}</Link>
            {test ? <Link href={copyEditorHref('kits', created.id)}>Open linked kit</Link> : null}
            <button type="button" className="btn btn-quiet" onClick={close}>Done</button>
          </div>
        </div>
      ) : (
        <form className="copy-form" onSubmit={submit}>
          <fieldset className="catalogue-draft-fields" disabled={saving || !!retry}>
            <legend>New {name}</legend>
            <label className="copy-field">Title<input name="title" required maxLength={COPY_TITLE_MAX} autoFocus /></label>
            <label className="copy-field">Description<textarea name="description" maxLength={COPY_DESCRIPTION_MAX} rows={3} /></label>
            {test ? (
              <>
                <label className="copy-field">Report type
                  <select name="domain" required defaultValue="">
                    <option value="" disabled>Choose a report type</option>
                    {REPORT_FAMILIES.map(family => <option key={family} value={family}>{FAMILY_LABEL[family]}</option>)}
                  </select>
                </label>
                <label className="copy-field">Specimen type<input name="specimen" required maxLength={120} /></label>
                <label className="copy-field">Eligibility summary<input name="eligibility" required maxLength={1200} /></label>
              </>
            ) : (
              <>
                <label className="copy-field">Product URL name<input name="slug" required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" aria-describedby="product-slug-hint" /></label>
                <p id="product-slug-hint" className="copy-hint">Use lowercase letters, numbers and hyphens.</p>
                <label className="copy-field">Format<input name="format" required maxLength={80} /></label>
                <label className="copy-field">Size<input name="size" required maxLength={80} /></label>
              </>
            )}
            <label className="copy-field">Price (₹)<input name="price" type="number" required min="0" max="1000000" step="0.01" /></label>
          </fieldset>
          {message ? <p role="alert">{message}</p> : null}
          <div className="admin-actions">
            {retry ? (
              <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void save(retry)}>
                {saving ? 'Checking…' : 'Retry draft save'}
              </button>
            ) : (
              <>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Create unpublished draft'}</button>
                <button type="button" className="btn btn-quiet" disabled={saving} onClick={close}>Cancel</button>
              </>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
