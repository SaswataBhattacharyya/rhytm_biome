'use client';

/**
 * Admin Hub landing (Relays 13–14). Live modules: Catalogue › Tests, Kits and
 * Products (read-only inventories) and Content › Section visibility. Record
 * editors and the operational modules from plans 19/36 are listed as later
 * slices without links, so nothing here pretends to work.
 */
import Link from 'next/link';
import { useEffect } from 'react';
import { INVENTORY_COPY, INVENTORY_KINDS } from '@rb-lab/shared';
import { formatPublishedAt } from './format';
import { AdminGate } from './AdminGate';
import { AdminShell } from './AdminShell';
import { useVisibilityEditor } from './useVisibilityEditor';

const LATER = [
  { name: 'Catalogue record editing', note: 'Create, edit, publish, hide and archive tests, kits and products' },
  { name: 'Orders and returns', note: 'Order queue, fulfilment and refunds' },
  { name: 'Lab and reports', note: 'Samples, report review and release' },
  { name: 'Site settings', note: 'Footer links, business location and other sections' },
];

export function AdminHub() {
  const { controller, state, sessionStatus } = useVisibilityEditor();
  useEffect(() => {
    document.title = 'Admin Hub — Rhythm Biome';
  }, []);
  return (
    <AdminShell>
      {state.s !== 'ready' ? (
        <AdminGate state={state} sessionStatus={sessionStatus} path="/admin" title="Admin Hub" onRetry={() => void controller?.load(true)} />
      ) : (
        <>
          <h1>Admin Hub</h1>
          <p className="lede">Staff tools for what customers see on the website and the Android app.</p>
          <h2 className="admin-h2">Catalogue</h2>
          <ul className="admin-modules admin-modules-3">
            {INVENTORY_KINDS.map((k) => (
              <li key={k} className="admin-module" data-live="true">
                <Link href={INVENTORY_COPY[k].path} className="am-link">
                  <span className="am-name">{INVENTORY_COPY[k].title}</span>
                  <span className="am-note">{INVENTORY_COPY[k].hub}</span>
                  <span className="am-meta">Read-only inventory</span>
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="admin-h2">Content</h2>
          <ul className="admin-modules">
            <li className="admin-module" data-live="true">
              <Link href="/admin/content/layouts/visibility" className="am-link">
                <span className="am-name">Section visibility</span>
                <span className="am-note">Hide or show optional sections on test and product pages, on web and Android.</span>
                <span className="am-meta">
                  Published revision {state.published.revision} · {formatPublishedAt(state.published.publishedAt)}
                </span>
              </Link>
            </li>
          </ul>
          <h2 className="admin-h2">Coming in later slices</h2>
          <ul className="admin-modules admin-later">
            {LATER.map((m) => (
              <li key={m.name} className="admin-module" data-live="false">
                <span className="am-name">{m.name}</span>
                <span className="am-note">{m.note}</span>
                <span className="am-chip">Not available yet</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminShell>
  );
}
