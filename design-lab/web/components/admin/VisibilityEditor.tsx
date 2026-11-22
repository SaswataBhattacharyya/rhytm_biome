'use client';

/**
 * Admin Hub › Content › Section visibility (Relay 13, plan 36).
 *
 * A searchable checklist with a **Hide section** checkbox per supported row.
 * Publishing controls render only after the protected GET succeeds. Edits
 * stay in this page until the server confirms Save changes; failures keep
 * them; a lost confirmation retries the exact save; a revision conflict
 * shows the latest values beside the edits.
 */
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import {
  PUBLISHED_VISIBILITY_KEYS,
  VISIBILITY_ROWS,
  matchesVisibilitySearch,
  type EditorState,
  type PublishedVisibilityKey,
} from '@rb-lab/shared';
import { AdminGate } from './AdminGate';
import { AdminShell } from './AdminShell';
import { formatPublishedAt } from './format';
import { useVisibilityEditor } from './useVisibilityEditor';

type Ready = Extract<EditorState, { s: 'ready' }>;

const ROW_NAME = Object.fromEntries(VISIBILITY_ROWS.map((r) => [r.key, r.name])) as Record<PublishedVisibilityKey, string>;
const word = (hidden: boolean) => (hidden ? 'Hidden' : 'Shown');

export function VisibilityEditor() {
  const { controller, state, sessionStatus } = useVisibilityEditor();
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  // During a conflict the comparison base is the latest published revision.
  const dirty = state.s === 'ready' && PUBLISHED_VISIBILITY_KEYS.some((k) => state.draft[k] !== (state.latest ?? state.published).hidden[k]);

  useEffect(() => {
    document.title = 'Section visibility — Admin Hub — Rhythm Biome';
  }, []);
  useEffect(() => {
    if (!dirty) setLeaveTo(null);
  }, [dirty]);

  const confirmLeave = (href: string) => {
    if (!dirty) return true;
    setLeaveTo(href);
    return false;
  };

  return (
    <AdminShell backToHub confirmLeave={confirmLeave}>
      {state.s !== 'ready' ? (
        <AdminGate
          state={state}
          sessionStatus={sessionStatus}
          path="/admin/content/layouts/visibility"
          title="Section visibility"
          onRetry={() => void controller?.load(true)}
        />
      ) : controller ? (
        <Editor state={state} dirty={dirty} controller={controller} leaveTo={leaveTo} onStay={() => setLeaveTo(null)} confirmLeave={confirmLeave} />
      ) : null}
    </AdminShell>
  );
}

function Editor({
  state,
  dirty,
  controller,
  leaveTo,
  onStay,
  confirmLeave,
}: {
  state: Ready;
  dirty: boolean;
  controller: NonNullable<ReturnType<typeof useVisibilityEditor>['controller']>;
  leaveTo: string | null;
  onStay: () => void;
  confirmLeave: (href: string) => boolean;
}) {
  const [query, setQuery] = useState('');
  const searchId = useId();
  const statusRef = useRef<HTMLDivElement>(null);
  const leaveRef = useRef<HTMLDivElement>(null);
  const conflictRef = useRef<HTMLHeadingElement>(null);
  const rows = VISIBILITY_ROWS.filter((r) => matchesVisibilitySearch(r, query));
  const publishing = state.phase === 'publishing';
  const conflict = state.phase === 'conflict' && state.latest;
  const base = state.latest ?? state.published;
  const changes = PUBLISHED_VISIBILITY_KEYS.filter((k) => state.draft[k] !== base.hidden[k]);

  // Move focus to the outcome so keyboard and screen reader users hear it.
  useEffect(() => {
    if (state.phase === 'conflict') conflictRef.current?.focus();
    else if (state.phase === 'success' || state.phase === 'failed' || state.phase === 'uncertain') statusRef.current?.focus();
  }, [state.phase]);
  useEffect(() => {
    if (leaveTo) leaveRef.current?.focus();
  }, [leaveTo]);

  return (
    <>
      <p className="eyebrow">Content · Layouts</p>
      <h1>Section visibility</h1>
      <p className="lede">
        Check <strong>Hide section</strong> to remove an optional section from the website and the Android app. Customers see a change only after
        Save changes is confirmed.
      </p>

      <dl className="vis-summary" aria-label="Publication status">
        <div>
          <dt>Published revision</dt>
          <dd data-testid="published-revision">
            {base.revision} <span className="vis-when">· {formatPublishedAt(base.publishedAt)}</span>
          </dd>
        </div>
        <div>
          <dt>Pending edits</dt>
          <dd data-testid="pending-edits" data-dirty={dirty ? 'true' : 'false'}>
            {dirty ? `${changes.length} unsaved ${changes.length === 1 ? 'change' : 'changes'} · not visible to customers` : 'None'}
          </dd>
        </div>
      </dl>

      {leaveTo ? (
        <div className="vis-leave" role="alertdialog" aria-labelledby="vis-leave-t" tabIndex={-1} ref={leaveRef}>
          <p id="vis-leave-t">
            <strong>Leave without saving?</strong> Your {changes.length === 1 ? 'change' : 'changes'} will be discarded and customers will keep seeing
            revision {base.revision}.
          </p>
          <div className="admin-actions">
            <button type="button" className="btn btn-primary" onClick={onStay} autoFocus>
              Keep editing
            </button>
            <Link href={leaveTo} className="btn btn-secondary">
              Discard and leave
            </Link>
          </div>
        </div>
      ) : null}

      <div className="vis-search">
        <label htmlFor={searchId}>Search sections</label>
        <input id={searchId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, screen or platform" autoComplete="off" />
        <p className="vis-count" aria-live="polite">
          {rows.length} of {VISIBILITY_ROWS.length} sections
        </p>
      </div>

      {conflict && state.latest ? (
        <section className="vis-conflict" aria-labelledby="vis-conflict-t">
          <h2 id="vis-conflict-t" tabIndex={-1} ref={conflictRef}>
            Published settings changed
          </h2>
          <p>{state.message}</p>
          <table className="vis-compare">
            <caption className="sr-only">Latest published values compared with your edits</caption>
            <thead>
              <tr>
                <th scope="col">Section</th>
                <th scope="col">Latest (revision {state.latest.revision})</th>
                <th scope="col">With your edits</th>
              </tr>
            </thead>
            <tbody>
              {PUBLISHED_VISIBILITY_KEYS.map((k) => (
                <tr key={k} data-differs={state.latest!.hidden[k] !== state.draft[k] ? 'true' : 'false'}>
                  <th scope="row">{ROW_NAME[k]}</th>
                  <td>{word(state.latest!.hidden[k])}</td>
                  <td>
                    {word(state.draft[k])}
                    {state.edited.includes(k) ? <span className="vt-pending">Your edit</span> : <span className="vt-same">Not edited by you</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="admin-actions">
            <button type="button" className="btn btn-primary" onClick={() => void controller.reapply()}>
              Apply my edits to revision {state.latest.revision}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => controller.reset()}>
              Use the latest values
            </button>
          </div>
        </section>
      ) : null}

      {rows.length ? (
        <table className="vis-table">
          <caption className="sr-only">Optional sections. Check Hide section to hide one.</caption>
          <thead>
            <tr>
              <th scope="col">Section</th>
              <th scope="col">Where it appears</th>
              <th scope="col">Published</th>
              <th scope="col">Hide section</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const pub = base.hidden[r.key];
              const draft = state.draft[r.key];
              const id = `hide-${r.key.replace('.', '-')}`;
              return (
                <tr key={r.key} data-key={r.key} data-changed={pub !== draft ? 'true' : 'false'}>
                  <th scope="row">
                    <span className="vt-name">{r.name}</span>
                    <code className="vt-key">{r.key}</code>
                    <span className="vt-effect">
                      <span>
                        <strong>Web:</strong> {r.web}
                      </span>
                      <span>
                        <strong>Android:</strong> {r.android}
                      </span>
                      <span className="vt-keeps">{r.keeps}</span>
                    </span>
                  </th>
                  <td data-label="Where it appears">
                    {r.screen}
                    <span className="vt-platforms">{r.platforms.map((p) => (p === 'web' ? 'Web' : 'Android')).join(' · ')}</span>
                  </td>
                  <td data-label="Published">
                    <span className="vt-state" data-hidden={pub ? 'true' : 'false'}>
                      {word(pub)}
                    </span>
                    {pub !== draft ? <span className="vt-pending">Will be {word(draft).toLowerCase()}</span> : null}
                  </td>
                  <td data-label="Hide section">
                    <label className="vt-check" htmlFor={id}>
                      <input
                        id={id}
                        type="checkbox"
                        checked={draft}
                        disabled={publishing}
                        onChange={(e) => controller.setHidden(r.key, e.target.checked)}
                        aria-describedby={`${id}-d`}
                      />
                      <span>Hide section</span>
                      <span id={`${id}-d`} className="sr-only">
                        {r.name}. Currently {word(pub).toLowerCase()} to customers.
                      </span>
                    </label>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="vis-empty">
          No sections match “{query}”.{' '}
          <button type="button" className="link-button" onClick={() => setQuery('')}>
            Clear search
          </button>
        </p>
      )}

      <div className="vis-actions">
        <button type="button" className="btn btn-primary" disabled={!dirty || publishing || !!conflict} onClick={() => void controller.save()} aria-describedby="vis-save-note">
          {publishing ? 'Publishing…' : 'Save changes'}
        </button>
        <button type="button" className="btn btn-secondary" disabled={(!dirty && !conflict) || publishing} onClick={() => controller.reset()}>
          Reset form
        </button>
        <p id="vis-save-note" className="vis-note">
          Publishes both settings together as one new revision for web and Android.
        </p>
      </div>

      <div className="vis-status" ref={statusRef} tabIndex={-1} role="status" aria-live="polite" data-phase={state.phase}>
        {publishing ? <p>Publishing… keep this page open.</p> : null}
        {state.phase === 'success' && state.saved ? (
          <p>
            <strong>Published revision {state.saved.revision}</strong> at {formatPublishedAt(state.saved.publishedAt)}. Open website and app screens pick
            it up within about 30 seconds, or when they’re next opened or focused.
          </p>
        ) : null}
        {(state.phase === 'failed' || state.phase === 'uncertain') && state.message ? (
          <div className="vis-problem" data-kind={state.phase}>
            <p>{state.message}</p>
            {state.pending ? (
              <button type="button" className="btn btn-primary" onClick={() => void controller.retry()}>
                Retry
              </button>
            ) : null}
          </div>
        ) : null}
        {state.phase === 'idle' && state.message ? <p>{state.message}</p> : null}
      </div>

      <nav className="admin-footer-nav" aria-label="Leave this page">
        <Link
          href="/admin"
          onClick={(e) => {
            if (!confirmLeave('/admin')) e.preventDefault();
          }}
        >
          Back to Admin Hub
        </Link>
        <Link
          href="/"
          onClick={(e) => {
            if (!confirmLeave('/')) e.preventDefault();
          }}
        >
          Exit Admin Hub
        </Link>
      </nav>
    </>
  );
}
