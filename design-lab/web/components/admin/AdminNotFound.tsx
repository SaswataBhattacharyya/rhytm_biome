'use client';

/** Unknown /admin/* route (Relay 13): no data, two ways out. */
import Link from 'next/link';
import { useEffect } from 'react';
import { AdminShell } from './AdminShell';

export function AdminNotFound() {
  useEffect(() => {
    document.title = 'Page not found — Admin Hub — Rhythm Biome';
  }, []);
  return (
    <AdminShell backToHub>
      <section className="admin-gate" data-state="not-found">
        <h1>This Admin Hub page doesn’t exist</h1>
        <p className="lede">It may be a later module or a mistyped link.</p>
        <div className="admin-actions">
          <Link href="/admin" className="btn btn-primary">
            Back to Admin Hub
          </Link>
          <Link href="/" className="btn btn-secondary">
            Leave Admin Hub
          </Link>
        </div>
      </section>
    </AdminShell>
  );
}
