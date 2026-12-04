import type { ReactNode } from 'react';

const drawings = {
  test: <><path d="M8 3h8M10 3v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8" /><path d="M11 18h.01" /></>,
  decide: <><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h6M9 16h3" /><path d="m13 17 2 2 4-4" /></>,
  restore: <><path d="M4 9 12 5l8 4v10l-8 3-8-3zM4 9l8 4 8-4m-8 4v9M8 7l8 4" /></>,
  engage: <><path d="M20 15a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z" /><path d="m8 10 3 3 4-5" /></>,
  retest: <><path d="M4 11a8 8 0 0 1 13-5l2 2m0-5v5h-5M20 13a8 8 0 0 1-13 5l-2-2m0 5v-5h5" /></>,
  publish: <><path d="M3 5h7a2 2 0 0 1 2 2v13a3 3 0 0 0-3-2H3zm18 0h-7a2 2 0 0 0-2 2v13a3 3 0 0 1 3-2h6zM6 9h3m-3 4h3m6-4h3m-3 4h3" /></>,
  intimate: <><path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z" /><path d="M12 15.5 8.9 12a1.8 1.8 0 0 1 3.1-1.8 1.8 1.8 0 0 1 3.1 1.8z" /></>,
  gut: <><path d="M9 3v4c0 1.6 1.1 2 2.3 1.5C17 6 21 9 20 14c-.7 4-3 6-6 6H9c-2 0-3-1-3-3v-2m4 2h4c1.5 0 3-1.5 3-3s-1-2.5-2.5-2.5H11a5 5 0 0 1-5-5V3" /></>,
  protein: <><path d="M4 12h16M7 7H4v10h3zm13 0h-3v10h3zM2 10v4m20-4v4" /></>,
  scalp: <><path d="M3 13c2 0 3 1 5 1s3-1 5-1 3 1 5 1 2-1 3-1M3 19h18M13 8c-2 2-3 6-2 9m1 0c2 0 3-1 3-3 0-3 1-6 4-10" /></>,
  skin: <><path d="M3 9c3 0 3-2 6-2s3 2 6 2 3-2 6-2M3 14c3 0 3-2 6-2s3 2 6 2 3-2 6-2M3 19c3 0 3-2 6-2s3 2 6 2 3-2 6-2" /><path d="M17 4h.01" /></>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 5 0 0 1 16 0v2" /></>,
} satisfies Record<string, ReactNode>;

export type EditorialIconName = keyof typeof drawings;

export function EditorialIcon({ name }: { name: EditorialIconName }) {
  return (
    <svg className="editorial-icon" aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
      {drawings[name]}
    </svg>
  );
}
