'use client';

import Link from 'next/link';
import { MicrobeLoading } from '../MicrobeLoading';

export function ReadError({ message, onRetry, what }: { message: string; onRetry: () => void; what: string }) {
  return (
    <div className="daily-banner" data-tone="danger" role="alert">
      <span>
        Couldn’t load {what}. {message}
      </span>
      <button type="button" className="btn btn-secondary btn-small" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function NotFound({ what, href, back }: { what: string; href: string; back: string }) {
  return (
    <div className="catalog-empty" role="status">
      <h1>This {what} isn’t available</h1>
      <p className="lede">It may have been removed or isn’t published yet.</p>
      <Link href={href} className="btn btn-primary">
        {back}
      </Link>
    </div>
  );
}

export function ListSkeleton({ rows = 2, label }: { rows?: number; label: string }) {
  return (
    <div className="catalog-skeleton">
      <MicrobeLoading>{label}</MicrobeLoading>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton-row" aria-hidden="true" />
      ))}
    </div>
  );
}
