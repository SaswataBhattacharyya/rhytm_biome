/**
 * Labelled kit-feature icons (Relay 12). Original line icons; every icon is
 * decorative and paired with its visible text label.
 */
import type { FeatureKind, TestFeature } from '@rb-lab/shared';

function FeatureIcon({ kind }: { kind: FeatureKind }) {
  const p = {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
  };
  switch (kind) {
    case 'specimen':
      return (
        <svg {...p}>
          <path d="M9 3h6 M10 3v12a2 2 0 0 0 4 0V3" />
          <path d="M10 10h4" />
        </svg>
      );
    case 'home':
      return (
        <svg {...p}>
          <path d="M4 11 12 4l8 7" />
          <path d="M6 10v9h12v-9" />
          <path d="M10 19v-5h4v5" />
        </svg>
      );
    case 'kit':
      return (
        <svg {...p}>
          <path d="M4 8 12 4l8 4v9l-8 4-8-4Z" />
          <path d="M4 8l8 4 8-4 M12 12v9" />
        </svg>
      );
    case 'report':
      return (
        <svg {...p}>
          <path d="M7 3h7l4 4v14H7Z" />
          <path d="M14 3v4h4" />
          <path d="M10 16v-3 M13 16v-5 M16 16v-2" />
        </svg>
      );
    case 'choice':
      return (
        <svg {...p}>
          <circle cx="8" cy="12" r="3.5" />
          <circle cx="16" cy="12" r="3.5" />
          <path d="M8 10.5v3 M6.5 12h3" />
        </svg>
      );
  }
}

export function TestFeatures({ features, limit }: { features: readonly TestFeature[]; limit?: number }) {
  const shown = typeof limit === 'number' ? features.slice(0, limit) : features;
  if (!shown.length) return null;
  return (
    <ul className="test-features" aria-label="Kit features">
      {shown.map((f) => (
        <li key={f.label}>
          <FeatureIcon kind={f.kind} />
          <span>{f.label}</span>
        </li>
      ))}
    </ul>
  );
}
