/**
 * Quiet "Coming soon" list (premium website plan, shared web changes).
 * Simple icon-and-text links keep these topics visually distinct from the
 * featured and active offerings. Scalp keeps its full page and purchase flow
 * for the CEO review; Baby Health and Pet Health are holding pages only and
 * stay out of checkout, the marketplace, the native app and indexing.
 */
import Link from 'next/link';
import { JourneyIcon } from './catalog/JourneyImage';

export const COMING_SOON = [
  { key: 'scalp', title: 'Scalp Health', href: '/journeys/scalp-health' },
  { key: 'babies', title: 'Baby Health', href: '/journeys/babies' },
  { key: 'pets', title: 'Pet Health', href: '/journeys/pets' },
] as const;

export type ComingSoonKey = (typeof COMING_SOON)[number]['key'];

/** Generic outline icons (original drawings): a rattle and a paw print. */
export function ComingSoonIcon({ kind }: { kind: ComingSoonKey }) {
  if (kind === 'scalp') return <JourneyIcon slug="scalp-health" />;
  const common = {
    width: 28, height: 28, viewBox: '0 0 28 28', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
    strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, focusable: false,
    className: 'soon-icon',
  };
  return kind === 'babies' ? (
    <svg {...common}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M15.6 15.6 22 22M20 24l4-4M8.5 9.5h.01M13.5 9.5h.01M9 13c1.2 1 2.8 1 4 0" />
    </svg>
  ) : (
    <svg {...common}>
      <ellipse cx="14" cy="18.5" rx="5" ry="4.2" />
      <ellipse cx="7" cy="12" rx="2.2" ry="2.8" />
      <ellipse cx="11.5" cy="7.5" rx="2.2" ry="2.8" />
      <ellipse cx="16.5" cy="7.5" rx="2.2" ry="2.8" />
      <ellipse cx="21" cy="12" rx="2.2" ry="2.8" />
    </svg>
  );
}

export function ComingSoon({ headingLevel = 2, id = 'coming-soon', className = '' }: {
  headingLevel?: 2 | 3;
  id?: string;
  className?: string;
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <section id={id} className={`coming-soon ${className}`.trim()} aria-labelledby={`${id}-title`}>
      <Heading id={`${id}-title`} className="coming-soon-title">Coming soon</Heading>
      <ul className="coming-soon-list">
        {COMING_SOON.map(({ key, title, href }) => (
          <li key={key}>
            <Link href={href} className="coming-soon-link">
              <ComingSoonIcon kind={key} />
              <span>{title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
