/**
 * Original small outline illustrations for the homepage panels.
 * currentColor = line colour; --panel-accent = fill accent.
 * Relay 12 adds `products` (a lidded jar beside a small pouch).
 * Relay 25 names the parts the homepage panels animate on hover/focus
 * (persona dots, wellness sprout, the three product packages); the drawing
 * is unchanged.
 */
type ArtKind = 'kit' | 'reports' | 'log' | 'progress' | 'products' | 'persona' | 'wellness';

export function PanelArt({ kind }: { kind: ArtKind }) {
  const common = {
    width: 72,
    height: 72,
    viewBox: '0 0 72 72',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
    className: 'panel-art',
  };
  switch (kind) {
    case 'persona':
      return (
        <svg {...common}>
          <circle cx="23" cy="25" r="9" />
          <path d="M7 56c0-12 6-20 16-20s16 8 16 20zM38 33h4c7 0 5-15 14-15M42 33h14M42 33c7 0 5 15 14 15" />
          <g fill="var(--panel-accent)">
            <circle className="pa-dot" cx="61" cy="18" r="5" />
            <circle className="pa-dot" cx="61" cy="33" r="5" />
            <circle className="pa-dot" cx="61" cy="48" r="5" />
          </g>
        </svg>
      );
    case 'wellness':
      return (
        <svg {...common}>
          <path d="M8 57h56M14 46c12 0 12-9 24-9 10 0 15-5 15-16" />
          <g fill="var(--panel-accent)">
            <circle cx="14" cy="46" r="5" />
            <circle cx="32" cy="38" r="5" />
            <circle cx="49" cy="32" r="5" />
            <path className="pa-sprout" d="M53 22c-8 1-12-4-13-10 7 0 12 4 13 10Zm0 0c1-9 6-13 13-13-1 7-5 13-13 13Z" />
          </g>
        </svg>
      );
    case 'kit':
      return (
        <svg {...common}>
          <path d="M14 28 L36 18 L58 28 L58 52 L36 62 L14 52 Z" />
          <path d="M14 28 L36 38 L58 28 M36 38 V62" />
          <circle cx="47" cy="45" r="5" fill="var(--panel-accent)" />
          <path d="M47 38.5v-2.5 M53.5 45h2.5 M47 51.5v2.5 M40.5 45H38 M51.6 40.4l1.8-1.8 M51.6 49.6l1.8 1.8 M42.4 49.6l-1.8 1.8 M42.4 40.4l-1.8-1.8" strokeWidth="1.4" />
        </svg>
      );
    case 'reports':
      return (
        <svg {...common}>
          <path d="M20 12 H44 L54 22 V60 H20 Z" />
          <path d="M44 12 V22 H54" />
          <rect x="27" y="40" width="5" height="12" rx="1.5" fill="var(--panel-accent)" />
          <rect x="35" y="34" width="5" height="18" rx="1.5" />
          <rect x="43" y="44" width="5" height="8" rx="1.5" />
          <path d="M27 28 H40" />
        </svg>
      );
    case 'log':
      return (
        <svg {...common}>
          <rect x="14" y="18" width="44" height="40" rx="8" />
          <path d="M14 30 H58 M26 12 V22 M46 12 V22" />
          <circle cx="36" cy="44" r="8" fill="var(--panel-accent)" />
          <path d="M32 44 L35 47 L40.5 41" />
        </svg>
      );
    case 'products':
      return (
        <svg {...common}>
          <g className="pa-pack" data-pack="bag">
            <path d="M44 27h21l-4 23h-4M45 32h19" />
          </g>
          <g className="pa-pack" data-pack="jar">
            <rect x="8" y="25" width="29" height="32" rx="6" />
            <path d="M13 25v-7h19v7" />
            <rect x="14" y="33" width="17" height="11" rx="2" fill="var(--panel-accent)" />
          </g>
          <g className="pa-pack" data-pack="box">
            <rect x="31" y="49" width="26" height="14" rx="4" fill="var(--surface)" />
            <path d="M35 49v-4h18v4m-16 6h14" />
          </g>
        </svg>
      );
    case 'progress':
      return (
        <svg {...common}>
          <path d="M12 58 H60" />
          <circle cx="18" cy="46" r="3.5" fill="var(--panel-accent)" />
          <circle cx="30" cy="40" r="3.5" fill="var(--panel-accent)" />
          <circle cx="42" cy="44" r="3.5" strokeDasharray="2 2.4" />
          <circle cx="54" cy="30" r="3.5" fill="var(--panel-accent)" />
          <path d="M21 44.5 L27 41.5 M45 41.5 L51.5 32.5" strokeWidth="1.4" />
        </svg>
      );
  }
}
