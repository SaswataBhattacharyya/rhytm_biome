'use client';

/**
 * Admin Hub › Catalogue › Tests | Products › Edit copy (Relay 16).
 *
 * Edits the title and description of one existing record. Editable content
 * renders only after the protected GET succeeds. Text is plain text (form
 * fields; the storefront renders it as text). Every state offers Back to
 * Tests/Products (with the originating list's filters), Back to Admin Hub
 * and Exit Admin Hub. Leaving with unsaved edits asks first (in-app links)
 * or shows the browser prompt (reload, close, typed address); browser Back
 * is never blocked, and a draft left that way is kept in this tab for the
 * same account and offered again on return.
 */
import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import {
  COPY_DESCRIPTION_MAX,
  COPY_TITLE_MAX,
  COPY_WORDS,
  FAMILY_LABEL,
  REPORT_FAMILIES,
  STATUS_LABEL,
  charCount,
  copyEditorHref,
  copyListHref,
  isReportFamily,
  normaliseCopyText,
  validateCopy,
  type AdminReturnPath,
  type CopyEditorState,
  type CopyKind,
  type CopyReady,
  type EditorState,
  type InventoryFilters,
} from '@rb-lab/shared';
import { AdminGate } from './AdminGate';
import { AdminShell } from './AdminShell';
import { ProductShippingWeights, ShippingWeight } from './ShippingWeight';
import { CatalogueStock } from './CatalogueStock';
import { CatalogueCover } from './CatalogueCover';
import { useCopyEditor } from './useCopyEditor';

type Controller = NonNullable<ReturnType<typeof useCopyEditor>['controller']>;

/** Map editor access to the shared Admin Hub gate states. */
function gateState(s: CopyEditorState, sessionStatus: string): EditorState | null {
  if (sessionStatus === 'restoring' || s.s === 'loading') return { s: 'loading' };
  if (s.s === 'signedOut') return { s: 'signedOut', reason: s.reason };
  if (s.s === 'denied') return { s: 'denied' };
  if (s.s === 'unavailable') return { s: 'unavailable', message: s.message };
  return null;
}

export function CopyEditorPage({ kind, id, from }: { kind: CopyKind; id: string; from: InventoryFilters }) {
  const words = COPY_WORDS[kind];
  const kitOnly = kind === 'kits';
  const pageTitle = kitOnly ? 'Manage kit visibility' : `Edit ${words.singular} copy`;
  const { controller, state, sessionStatus, mode, markDiscarded } = useCopyEditor(kind, id);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const listHref = copyListHref(kind, from);
  const selfHref = copyEditorHref(kind, id, from) as AdminReturnPath;
  const ready = state.s === 'ready' ? state : null;
  const dirty = !!ready && !!controller && controller.dirty;
  const saving = ready?.phase === 'saving';
  const holdExit = dirty || saving;

  useEffect(() => {
    document.title = `${ready ? `${kitOnly ? 'Manage' : 'Edit'} ${ready.record.title}` : pageTitle} — Admin Hub — Rhythm Biome`;
  }, [ready?.record.title, kitOnly, pageTitle]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!holdExit) setLeaveTo(null);
  }, [holdExit]);

  // Reload, close or a typed address with unsaved edits (or a save in flight): browser prompt.
  useEffect(() => {
    if (!holdExit) return;
    const onBefore = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBefore);
    return () => window.removeEventListener('beforeunload', onBefore);
  }, [holdExit]);

  const confirmLeave = (href: string) => {
    if (!holdExit) return true;
    setLeaveTo(href);
    return false;
  };
  const guard = (href: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (!confirmLeave(href)) e.preventDefault();
  };
  const gate = gateState(state, sessionStatus);

  return (
    <AdminShell backToHub confirmLeave={confirmLeave}>
      <nav aria-label={words.list} className="admin-crumbs copy-crumbs">
        <Link href={listHref} className="admin-back" onClick={guard(listHref)}>
          <span aria-hidden="true">←</span> Back to {words.list}
        </Link>
      </nav>

      {state.s === 'missing' ? (
        <section className="admin-gate" data-state="missing">
          <p className="eyebrow">Catalogue · {words.list}</p>
          <h1>This {words.singular} isn’t in the catalogue</h1>
          <p className="lede">The link may be wrong, or the record no longer exists. Nothing was changed.</p>
          <div className="admin-actions">
            <Link href={listHref} className="btn btn-primary">
              Back to {words.list}
            </Link>
          </div>
        </section>
      ) : gate || !ready || !controller ? (
        <AdminGate
          state={gate ?? { s: 'loading' }}
          sessionStatus={sessionStatus}
          path={selfHref}
          title={pageTitle}
          onRetry={() => void controller?.load(true)}
        />
      ) : (
        <Editor
          kind={kind}
          state={ready}
          controller={controller}
          dirty={dirty}
          synthetic={mode === 'fixture'}
          leaveTo={leaveTo}
          onStay={() => setLeaveTo(null)}
          onDiscardLeave={markDiscarded}
        />
      )}

      <nav className="admin-footer-nav" aria-label="Leave this page">
        <Link href={listHref} onClick={guard(listHref)}>
          Back to {words.list}
        </Link>
        <Link href="/admin" onClick={guard('/admin')}>
          Back to Admin Hub
        </Link>
        <Link href="/" onClick={guard('/')}>
          Exit Admin Hub
        </Link>
      </nav>
    </AdminShell>
  );
}

const ERROR_TEXT = {
  title: { required: 'Enter a title.', tooLong: `Use ${COPY_TITLE_MAX} characters or fewer.` },
  description: { required: '', tooLong: `Use ${COPY_DESCRIPTION_MAX} characters or fewer.` },
} as const;

function Editor({
  kind,
  state,
  controller,
  dirty,
  synthetic,
  leaveTo,
  onStay,
  onDiscardLeave,
}: {
  kind: CopyKind;
  state: CopyReady;
  controller: Controller;
  dirty: boolean;
  synthetic: boolean;
  leaveTo: string | null;
  onStay: () => void;
  onDiscardLeave: () => void;
}) {
  const words = COPY_WORDS[kind];
  const kitOnly = kind === 'kits';
  const managesCategory = kind === 'products' && !synthetic;
  const pageTitle = kitOnly ? 'Manage kit visibility' : `Edit ${words.singular} copy`;
  const ids = { title: useId(), desc: useId(), titleHint: useId(), descHint: useId(), titleErr: useId(), descErr: useId(), note: useId() };
  const statusRef = useRef<HTMLDivElement>(null);
  const leaveRef = useRef<HTMLDivElement>(null);
  const conflictRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [confirmRevision, setConfirmRevision] = useState<{ revision: number; action: 'publish' | 'hide' | 'archive' | 'restore' } | null>(null);
  const publicationRef = useRef<HTMLButtonElement>(null);
  const { record, draft, phase, latest } = state;
  const saving = phase === 'saving';
  const conflict = phase === 'conflict' && latest ? latest : null;
  const v = validateCopy(draft);
  const titleN = charCount(normaliseCopyText(draft.title));
  const descN = charCount(normaliseCopyText(draft.description));
  const published = (conflict ?? record).status === 'published';
  const archived = (conflict ?? record).status === 'archived';
  const action = archived ? 'restore' : published ? 'hide' : 'publish';
  const actionLabel = archived ? 'Restore as unpublished' : published ? 'Hide from storefront' : 'Publish to storefront';
  const archiveRef = useRef<HTMLButtonElement>(null);
  const publicationPending = !!state.pending && 'status' in state.pending.body;
  const publicationDisabled = dirty || !!conflict || saving || !!state.pending;
  const confirming = confirmRevision?.revision === record.revision && !publicationDisabled ? confirmRevision.action : null;
  const titleErr = state.showErrors && v.title ? ERROR_TEXT.title[v.title] : null;
  const descErr = state.showErrors && v.description ? ERROR_TEXT.description[v.description] : null;
  const fieldNote = (k: 'title' | 'description') =>
    !conflict ? '' : state.edited.includes(k) ? (normaliseCopyText(draft[k]) === conflict[k] ? 'your edit, same as saved' : 'your edit') : 'not changed by you, latest text kept';

  // Move focus to the outcome so keyboard and screen reader users hear it.
  useEffect(() => {
    if (phase === 'conflict') conflictRef.current?.focus();
    else if (phase === 'saved' || phase === 'failed' || phase === 'uncertain') statusRef.current?.focus();
  }, [phase]);
  useEffect(() => {
    if (leaveTo) leaveRef.current?.focus();
  }, [leaveTo]);
  useEffect(() => {
    if (state.showErrors && !v.ok) summaryRef.current?.focus();
    // Only when an attempt surfaces the errors.
  }, [state.showErrors, state.attempts]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    void controller.save();
  };

  return (
    <>
      <p className="eyebrow">Catalogue · {words.list}</p>
      <h1>{pageTitle}</h1>
      <p className="lede copy-lede">
        Manage the {kitOnly ? 'storefront availability' : 'copy and storefront visibility'} of <strong>{record.title || 'this record'}</strong>.
      </p>

      <dl className="vis-summary copy-summary" aria-label="Record status">
        <div>
          <dt>Status</dt>
          <dd>
            <span className="inv-badge" data-status={(conflict ?? record).status}>
              {STATUS_LABEL[(conflict ?? record).status]}
            </span>
          </dd>
        </div>
        <div>
          <dt>Saved revision</dt>
          <dd data-testid="copy-revision">{(conflict ?? record).revision}</dd>
        </div>
        {!kitOnly && !archived ? (
          <div>
            <dt>Unsaved edits</dt>
            <dd data-testid="copy-dirty" data-dirty={dirty ? 'true' : 'false'}>
              {dirty ? 'Yes · not saved' : 'None'}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>Record ID</dt>
          <dd>
            <code className="inv-id">{record.id}</code>
          </dd>
        </div>
      </dl>

      <p className="copy-note" id={ids.note} data-status={(conflict ?? record).status}>
        {archived ? (
          <><strong>This {words.singular} is archived.</strong> Restore it as unpublished to edit or publish it.</>
        ) : kitOnly ? (
          <><strong>This kit is {record.status}.</strong> Customers can order it when its test and kit are both published.</>
        ) : published ? (
          <>
            <strong>This {words.singular} is published.</strong> After you save, customers on the website and in the Android app see the new copy when the
            storefront next refreshes, typically within 30 seconds or when an open page regains focus.
          </>
        ) : (
          <>
            <strong>This {words.singular} is unpublished.</strong> Saved copy stays private. Customers can’t see this {words.singular} until it’s published.
          </>
        )}
        {synthetic ? <span className="inv-synthetic"> Synthetic preview: saves go to a local stand-in, not the pilot catalogue.</span> : null}
      </p>

      {kitOnly && !synthetic && !archived ? (
        <ShippingWeight key={record.id} path={'/v1/admin/catalogue/kits/' + encodeURIComponent(record.id) + '/shipping-weight'} />
      ) : null}
      {kind === 'products' && !synthetic && !archived ? <ProductShippingWeights key={record.id} id={record.id} /> : null}
      {!synthetic && !archived && kind !== 'tests' ? <CatalogueStock key={record.id} kind={kind} id={record.id} /> : null}

      {!synthetic && !archived && kind !== 'tests' ? <CatalogueCover key={record.id} kind={kind} id={record.id} /> : null}

      <section className="vis-summary" aria-label="Storefront publication">
        {confirming ? (
          <div>
            <p>
              {
                confirming === 'archive' ? `Archive this ${words.singular}? Existing orders remain accessible. You can restore the record later.`
                : confirming === 'restore' ? `Restore this ${words.singular} as unpublished? It will become available in the storefront after a separate publish.`
                : kitOnly
                ? (published ? 'This kit will become unavailable to order. Published test pages and existing orders stay accessible.' : 'This kit will become available to order when its linked test is published.')
                : published
                ? `This ${words.singular}${kind === 'tests' ? ' and its linked kit offer' : ''} will disappear from the storefront. Customers can still access existing orders.`
                : `The saved ${words.singular} will appear on the website and app.${kind === 'tests' ? ' Its kit will be available to order when the kit is also published.' : ''}`}
            </p>
            <div className="admin-actions">
              <button type="button" className="btn btn-primary" autoFocus onClick={() => {
                setConfirmRevision(null);
                void controller.changePublication(record.revision, confirming === 'archive' ? 'archived' : confirming === 'publish' ? 'published' : 'unpublished');
              }}>
                {`Confirm ${confirming}`}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => {
                setConfirmRevision(null);
                requestAnimationFrame(() => (confirming === 'archive' ? archiveRef : publicationRef).current?.focus());
              }}>Cancel</button>
            </div>
          </div>
        ) : (
          <div>
            <div className="admin-actions">
              <button ref={publicationRef} type="button" className="btn btn-secondary" disabled={publicationDisabled} onClick={() => setConfirmRevision({ revision: record.revision, action })}>
                {actionLabel}
              </button>
              {!archived ? (
                <button ref={archiveRef} type="button" className="btn btn-secondary" disabled={publicationDisabled} onClick={() => setConfirmRevision({ revision: record.revision, action: 'archive' })}>
                  Archive {words.singular}
                </button>
              ) : null}
            </div>
            {dirty ? <p className="copy-hint">Save or discard your copy edits first.</p> : null}
          </div>
        )}
      </section>

      {state.restored && phase !== 'conflict' ? (
        <div className="copy-restored" role="status">
          <p>
            <strong>Unsaved edits restored.</strong> You left this page earlier without saving. They aren’t visible to customers.
          </p>
          <button type="button" className="btn btn-secondary" onClick={() => controller.discard()}>
            Discard these edits
          </button>
        </div>
      ) : null}

      {leaveTo ? (
        <div className="vis-leave" role="alertdialog" aria-labelledby="copy-leave-t" aria-describedby="copy-leave-d" tabIndex={-1} ref={leaveRef}>
          <p id="copy-leave-t">
            <strong>{saving ? 'A save is still in progress.' : 'Leave without saving?'}</strong>
          </p>
          <p id="copy-leave-d">
            {saving
              ? 'If you leave now you won’t see whether it was saved. Stay to see the result.'
              : `Your edits will be discarded. ${published ? 'Customers keep seeing' : 'The record keeps'} revision ${(conflict ?? record).revision}.`}
          </p>
          <div className="admin-actions">
            <button type="button" className="btn btn-primary" onClick={onStay} autoFocus>
              {saving ? 'Stay on this page' : 'Keep editing'}
            </button>
            <Link href={leaveTo} className="btn btn-secondary" onClick={onDiscardLeave}>
              {saving ? 'Leave anyway' : 'Discard and leave'}
            </Link>
          </div>
        </div>
      ) : null}

      {conflict ? (
        <section className="vis-conflict copy-conflict" aria-labelledby="copy-conflict-h">
          <h2 id="copy-conflict-h" tabIndex={-1} ref={conflictRef}>
            This {words.singular} changed while you were editing
          </h2>
          <p>{state.message}</p>
          <p className="copy-hint">Fields you didn’t change now show the latest saved text. You can keep editing below before saving.</p>
          <div className="copy-compare">
            <div className="copy-version" data-version="latest">
              <h3>Saved revision {conflict.revision}</h3>
              <p className="copy-version-label">Title</p>
              <p className="copy-version-text">{conflict.title}</p>
              <p className="copy-version-label">Description</p>
              <p className="copy-version-text">{conflict.description || <span className="inv-untitled">Empty</span>}</p>
              {managesCategory && <><p className="copy-version-label">Category</p><p>{conflict.category ? FAMILY_LABEL[conflict.category] : 'Uncategorized'}</p></>}
            </div>
            <div className="copy-version" data-version="draft">
              <h3>Your draft</h3>
              <p className="copy-version-label">Title · {fieldNote('title')}</p>
              <p className="copy-version-text">{normaliseCopyText(draft.title) || <span className="inv-untitled">Empty</span>}</p>
              <p className="copy-version-label">Description · {fieldNote('description')}</p>
              <p className="copy-version-text">{normaliseCopyText(draft.description) || <span className="inv-untitled">Empty</span>}</p>
              {managesCategory && <><p className="copy-version-label">Category · {state.edited.includes('category') ? 'your edit' : 'latest value'}</p><p>{draft.category ? FAMILY_LABEL[draft.category] : 'Uncategorized'}</p></>}
            </div>
          </div>
          <label className="copy-reviewed">
            <input type="checkbox" checked={state.reviewed} onChange={(e) => controller.setReviewed(e.target.checked)} />
            <span>I’ve compared my draft with revision {conflict.revision}</span>
          </label>
          <div className="admin-actions">
            <button type="button" className="btn btn-primary" disabled={!state.reviewed || saving} onClick={() => void controller.saveOverLatest()}>
              Save my draft as the new version
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => controller.useLatest()}>
              Use revision {conflict.revision} instead
            </button>
          </div>
        </section>
      ) : null}

      {state.showErrors && !v.ok ? (
        <div className="vis-problem copy-errors" role="alert" tabIndex={-1} ref={summaryRef}>
          <p>
            <strong>Fix {v.title && v.description ? 'these' : 'this'} before saving:</strong>
          </p>
          <ul>
            {titleErr ? (
              <li>
                <button type="button" className="link-button" onClick={() => document.getElementById(ids.title)?.focus()}>
                  Title: {titleErr}
                </button>
              </li>
            ) : null}
            {descErr ? (
              <li>
                <button type="button" className="link-button" onClick={() => document.getElementById(ids.desc)?.focus()}>
                  Description: {descErr}
                </button>
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}

      {!kitOnly && !archived ? (
        <form className="copy-form" onSubmit={onSubmit} noValidate aria-describedby={ids.note}>
          <div className="copy-field" data-invalid={titleErr ? 'true' : undefined}>
            <label htmlFor={ids.title}>
              Title <span className="copy-req">(required)</span>
            </label>
            <p className="copy-hint" id={ids.titleHint}>
              Shown on the storefront list and the {words.singular} page.{' '}
              <span className="copy-count" data-over={titleN > COPY_TITLE_MAX ? 'true' : undefined}>
                {titleN} of {COPY_TITLE_MAX} characters
              </span>
            </p>
            {titleErr ? (
              <p className="copy-error" id={ids.titleErr}>
                {titleErr}
              </p>
            ) : null}
            <input
              id={ids.title}
              type="text"
              value={draft.title}
              onChange={(e) => controller.setField('title', e.target.value)}
              readOnly={saving || publicationPending}
              aria-required="true"
              aria-invalid={titleErr ? true : undefined}
              aria-describedby={`${ids.titleHint}${titleErr ? ` ${ids.titleErr}` : ''}`}
              autoComplete="off"
              spellCheck
            />
          </div>

          <div className="copy-field" data-invalid={descErr ? 'true' : undefined}>
            <label htmlFor={ids.desc}>
              Description <span className="copy-req">(optional)</span>
            </label>
            <p className="copy-hint" id={ids.descHint}>
              Plain text, no formatting; customers see it as one paragraph under “{words.aboutSection}”. Leave it empty to remove that section.{' '}
              <span className="copy-count" data-over={descN > COPY_DESCRIPTION_MAX ? 'true' : undefined}>
                {descN} of {COPY_DESCRIPTION_MAX} characters
              </span>
            </p>
            {descErr ? (
              <p className="copy-error" id={ids.descErr}>
                {descErr}
              </p>
            ) : null}
            <textarea
              id={ids.desc}
              rows={8}
              value={draft.description}
              onChange={(e) => controller.setField('description', e.target.value)}
              readOnly={saving || publicationPending}
              aria-invalid={descErr ? true : undefined}
              aria-describedby={`${ids.descHint}${descErr ? ` ${ids.descErr}` : ''}`}
              spellCheck
            />
          </div>

          {managesCategory && (
            <label className="copy-field">
              Category
              <select
                value={draft.category ?? ''}
                disabled={saving || publicationPending}
                onChange={(event) => {
                  const value = event.target.value;
                  controller.setField('category', isReportFamily(value) ? value : null);
                }}
              >
                <option value="">Uncategorized</option>
                {REPORT_FAMILIES.map(family => <option key={family} value={family}>{FAMILY_LABEL[family]}</option>)}
              </select>
            </label>
          )}
          {!conflict ? (
            <div className="vis-actions">
              <button type="submit" className="btn btn-primary" disabled={saving || publicationPending} aria-busy={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <button type="button" className="btn btn-secondary" disabled={!dirty || saving} onClick={() => controller.discard()}>
                Discard edits
              </button>
              <p className="vis-note">Leading and trailing spaces are removed when you save.</p>
            </div>
          ) : null}
        </form>
      ) : null}

      <div className="vis-status" ref={statusRef} tabIndex={-1} role="status" aria-live="polite" data-phase={phase === 'saved' ? 'success' : phase}>
        {saving ? <p>Saving… keep this page open.</p> : null}
        {phase === 'saved' && state.saved ? (
          <p>
            <strong>{state.message ?? `Saved as revision ${state.saved.revision}.`}</strong>{' '}
            {state.saved.status === 'published'
              ? 'Open storefront pages update on their next refresh.'
              : state.saved.status === 'archived' ? 'This record is archived.'
              : kitOnly ? 'This kit is unavailable to order.' : 'This record is unpublished, so customers can’t see it.'}
          </p>
        ) : null}
        {(phase === 'failed' || phase === 'uncertain') && state.message ? (
          <div className="vis-problem" data-kind={phase}>
            <p>{state.message}</p>
            {state.pending ? (
              <button type="button" className="btn btn-primary" onClick={() => void controller.retry()}>
                Retry
              </button>
            ) : null}
          </div>
        ) : null}
        {phase === 'idle' && state.message ? <p>{state.message}</p> : null}
      </div>
    </>
  );
}
