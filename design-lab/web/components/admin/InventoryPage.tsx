'use client';

/**
 * Admin Hub › Catalogue › Tests | Kits | Products (Relay 14).
 *
 * Inventory: server-side search and status filters, cursor paging
 * ("Load more"), loading / empty / retry / permission states. Rows render
 * only after the protected GET succeeds; every state keeps Back to Admin Hub
 * and Exit Admin Hub.
 *
 * Relay 16: Tests and Products rows offer **Edit copy** (title and
 * description), linking to /admin/catalogue/{kind}/{id}/copy with the
 * current filters so the editor's Back link restores this list. The same
 * editor also manages publication. Kits have a separate publication action.
 */
import { MicrobeLoading } from '../MicrobeLoading';
import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  INVENTORY_COPY,
  INVENTORY_SEARCH_MAX,
  STATUS_LABEL,
  copyEditorHref,
  inventoryFilterParams,
  isCopyId,
  type EditorState,
  type InventoryKind,
  type InventoryState,
  type InventoryStatus,
} from '@rb-lab/shared';
import { AdminGate } from './AdminGate';
import { AdminShell } from './AdminShell';
import { useInventory } from './useInventory';
import { CreateCatalogueDraft } from './CreateCatalogueDraft';

const STATUS_OPTIONS: { value: InventoryStatus | null; label: string }[] = [
  { value: null, label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'unpublished', label: 'Unpublished' },
  { value: 'archived', label: 'Archived' },
];

/** Map inventory access to the shared Admin Hub gate states. */
function gateState(s: InventoryState | null, sessionStatus: string): EditorState | null {
  if (!s || sessionStatus === 'restoring') return { s: 'loading' };
  if (s.access === 'signedOut') return { s: 'signedOut', reason: 'none' };
  if (s.access === 'expired') return { s: 'signedOut', reason: 'expired' };
  if (s.access === 'denied') return { s: 'denied' };
  if (s.access === 'unknown') {
    if (s.phase === 'error') return { s: 'unavailable', message: s.message ?? 'The catalogue service is temporarily unavailable.' };
    return { s: 'loading' };
  }
  return null;
}

export function InventoryPage({ kind }: { kind: InventoryKind }) {
  const copy = INVENTORY_COPY[kind];
  const { controller, state, sessionStatus, mode } = useInventory(kind);
  useEffect(() => {
    document.title = `${copy.title} — Admin Hub — Rhythm Biome`;
  }, [copy.title]);
  const gate = gateState(state, sessionStatus);
  const filters = state ? inventoryFilterParams(state.filters).toString() : '';
  return (
    <AdminShell backToHub>
      {gate || !state || !controller ? (
        <AdminGate
          state={gate ?? { s: 'loading' }}
          sessionStatus={sessionStatus}
          path={filters ? `${copy.path}?${filters}` : copy.path}
          title={copy.title}
          onRetry={() => void controller?.retry()}
        />
      ) : (
        <Inventory kind={kind} state={state} controller={controller} synthetic={mode === 'fixture'} />
      )}
      <nav className="admin-footer-nav" aria-label="Leave this page">
        <Link href="/admin">Back to Admin Hub</Link>
        <Link href="/">Exit Admin Hub</Link>
      </nav>
    </AdminShell>
  );
}

function Inventory({
  kind,
  state,
  controller,
  synthetic,
}: {
  kind: InventoryKind;
  state: InventoryState;
  controller: NonNullable<ReturnType<typeof useInventory>['controller']>;
  synthetic: boolean;
}) {
  const copy = INVENTORY_COPY[kind];
  const searchId = useId();
  const [draft, setDraft] = useState(state.filters.search);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstNew = useRef<number | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const { filters, phase, rows } = state;
  const filtered = !!filters.search || !!filters.status;

  // Keep the box in step when filters change elsewhere (Clear filters, URL).
  useEffect(() => {
    setDraft(state.filters.search);
  }, [state.filters.search]);

  useEffect(
    () => () => {
      if (debounce.current) clearTimeout(debounce.current);
    },
    [],
  );

  // After Load more, move focus to the first newly loaded row so keyboard users continue from there.
  useEffect(() => {
    if (phase === 'ready' && firstNew.current !== null) {
      const row = tableRef.current?.querySelectorAll<HTMLTableRowElement>('tbody tr')[firstNew.current];
      row?.focus();
      firstNew.current = null;
    }
  }, [phase, rows.length]);

  const applySearch = (value: string) => {
    if (debounce.current) clearTimeout(debounce.current);
    void controller.setFilters({ search: value });
  };
  const onType = (value: string) => {
    setDraft(value);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => void controller.setFilters({ search: value }), 400);
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    applySearch(draft);
  };
  const clear = () => {
    if (debounce.current) clearTimeout(debounce.current);
    setDraft('');
    void controller.setFilters({ search: '', status: null });
  };

  const summary =
    phase === 'loading'
      ? `Loading ${copy.plural}…`
      : phase === 'error'
        ? `Couldn’t load ${copy.plural}.`
        : rows.length === 0
          ? `No ${copy.plural} to show.`
          : `Showing ${rows.length} ${rows.length === 1 ? copy.singular : copy.plural}${state.nextCursor ? ' · more available' : ''}${filtered ? ' for these filters' : ''}.`;

  const actionLabel = kind === 'kits' ? 'Manage visibility' : 'Edit copy';

  return (
    <>
      <p className="eyebrow">Catalogue</p>
      <h1>{copy.title}</h1>
      <p className="lede">{copy.lede}</p>
      <p className="inv-readonly">
        <strong>{actionLabel}</strong> {kind === 'kits' ? 'opens the kit publication controls.' : 'opens the title, description and publication controls.'}
        {synthetic ? <span className="inv-synthetic"> Showing synthetic rows — not the pilot inventory.</span> : null}
      </p>

      {!synthetic && kind !== 'kits' ? (
        <CreateCatalogueDraft kind={kind} filters={filters} onCreated={() => void controller.setFilters({}, true)} />
      ) : null}

      <form className="inv-filters" role="search" aria-label={`Filter ${copy.plural}`} onSubmit={onSubmit}>
        <div className="inv-search">
          <label htmlFor={searchId}>Search {copy.plural}</label>
          <div className="inv-search-row">
            <input
              id={searchId}
              type="search"
              value={draft}
              maxLength={INVENTORY_SEARCH_MAX}
              onChange={(e) => onType(e.target.value)}
              placeholder="Title"
              autoComplete="off"
            />
            <button type="submit" className="btn btn-secondary">
              Search
            </button>
          </div>
        </div>
        <fieldset className="inv-status">
          <legend>Status</legend>
          <div className="inv-status-options">
            {STATUS_OPTIONS.map((o) => (
              <label key={o.label} className="inv-radio">
                <input
                  type="radio"
                  name={`status-${kind}`}
                  checked={filters.status === o.value}
                  onChange={() => void controller.setFilters({ status: o.value })}
                />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {filtered ? (
          <button type="button" className="btn btn-quiet inv-clear" onClick={clear}>
            Clear filters
          </button>
        ) : null}
      </form>

      <p className="inv-summary" role="status" aria-live="polite" data-phase={phase}>
        {summary}
      </p>

      {phase === 'error' ? (
        <div className="vis-problem" data-kind="failed">
          <p>{state.message}</p>
          <button type="button" className="btn btn-primary" onClick={() => void controller.retry()}>
            Retry
          </button>
        </div>
      ) : phase === 'loading' ? (
        <MicrobeLoading size="large">Loading {copy.plural}…</MicrobeLoading>
      ) : rows.length === 0 ? (
        <div className="inv-empty">
          <p>
            {filters.search
              ? `No ${copy.plural} match “${filters.search}”${filters.status ? ` with status ${STATUS_LABEL[filters.status]}` : ''}.`
              : filters.status
                ? `No ${STATUS_LABEL[filters.status].toLowerCase()} ${copy.plural}.`
                : `There are no ${copy.plural} yet.`}
          </p>
          {filtered ? (
            <button type="button" className="btn btn-secondary" onClick={clear}>
              Clear filters
            </button>
          ) : null}
        </div>
      ) : (
        <table className="inv-table" ref={tableRef} data-kind={kind}>
          <caption className="sr-only">
            {copy.title}: {rows.length} shown, ordered by record ID. Each row has a {actionLabel} link.
          </caption>
          <thead>
            <tr>
              <th scope="col">{kind === 'kits' ? 'Kit offer' : 'Title'}</th>
              <th scope="col">Status</th>
              {kind === 'kits' ? <th scope="col">Linked test</th> : null}
              <th scope="col">Record ID</th>
              <th scope="col"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} tabIndex={-1} data-id={r.id} data-status={r.status}>
                <th scope="row">{r.title || <span className="inv-untitled">Untitled</span>}</th>
                <td data-label="Status">
                  <span className="inv-badge" data-status={r.status}>
                    {STATUS_LABEL[r.status]}
                  </span>
                </td>
                {kind === 'kits' ? (
                  <td data-label="Linked test">{r.linked_test_id ? <code className="inv-id">{r.linked_test_id}</code> : <span className="inv-untitled">Not linked</span>}</td>
                ) : null}
                <td data-label="Record ID">
                  <code className="inv-id">{r.id}</code>
                </td>
                <td data-label="Actions" className="inv-actions">
                  {isCopyId(r.id) ? (
                    <Link href={copyEditorHref(kind, r.id, filters)} className="btn btn-secondary inv-edit">
                      {actionLabel}<span className="sr-only"> for {r.title || 'untitled record'}</span>
                    </Link>
                  ) : (
                    <span className="inv-untitled">Can’t be edited here</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {phase === 'errorMore' ? (
        <div className="vis-problem inv-more-problem" data-kind="failed">
          <p>{state.message} The rows above are still current.</p>
          <button type="button" className="btn btn-primary" onClick={() => void controller.retry()}>
            Retry loading more
          </button>
        </div>
      ) : state.nextCursor && (phase === 'ready' || phase === 'more') ? (
        <div className="inv-more">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={phase === 'more'}
            aria-busy={phase === 'more'}
            onClick={() => {
              firstNew.current = rows.length;
              void controller.more();
            }}
          >
            {phase === 'more' ? <MicrobeLoading announce={false}>Loading…</MicrobeLoading> : `Load more ${copy.plural}`}
          </button>
        </div>
      ) : null}
    </>
  );
}
