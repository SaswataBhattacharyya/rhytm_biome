'use client';

/**
 * AMBIENT-02 (Relay 19) — enlarged, in-focus organisms on customer pages other
 * than the homepage. They carry the look of the field under the homepage
 * glass (crisp rim, light membrane band, dotted nucleoid, soft halo in dark)
 * and drift slowly through measured free space:
 *
 *  - ≥1240 px: four organisms in the page gutters, beside the reading column
 *    (columns are ≤860 px, so the gutters start 450 px from the centre);
 *  - <1240 px (phones, tablets): one organism in the band beside the page's
 *    back link, between the header and the first content block. Pages whose
 *    first row is not a back link have no free band there, so none is shown.
 *
 * Motion is run-and-tumble: a slow run along the body axis, a pause to turn,
 * another run. Keyframes are generated from the measured zone size: one CSS
 * transform animation per organism plus a small CSS bob. Nothing is drawn
 * until the zone has been measured. Decorative only: aria-hidden,
 * pointer-events: none, kept out of text, forms, checkout controls and report
 * content. Pause freezes them (`[data-motion='paused']`); reduced motion shows
 * the still first pose. The Admin Hub does not use this component.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { hexToRgb, rimColor, shapeOf, shapeToSvg, type MicrobeKind, type ThemeName } from '@rb-lab/shared';
import { usePrefs } from './PrefsProvider';

interface Accent {
  kind: MicrobeKind;
  /** Shape size (px at 1:1). */
  size: number;
  color: string;
  seed: number;
  /** Waypoints as fractions of the zone's free area; the loop closes back to the first. */
  path: Array<[number, number]>;
  /** Run speed (px/s). */
  speed: number;
}

type GutterKey = 'l1' | 'l2' | 'r1' | 'r2';
const GUTTER: Record<GutterKey, Accent> = {
  l1: { kind: 'shortRod', size: 28, color: '#C98B6B', seed: 43, speed: 10, path: [[0.15, 0.2], [0.85, 0.42], [0.3, 0.78], [0.7, 0.95], [0.05, 0.6]] },
  l2: { kind: 'hairy', size: 20, color: '#8FA7C9', seed: 41, speed: 7, path: [[0.7, 0.1], [0.25, 0.45], [0.8, 0.85], [0.35, 0.95]] },
  r1: { kind: 'flagellate', size: 18, color: '#9CB98A', seed: 44, speed: 11, path: [[0.8, 0.15], [0.2, 0.35], [0.7, 0.62], [0.25, 0.92], [0.9, 0.7]] },
  r2: { kind: 'chain', size: 8, color: '#B7A0C9', seed: 42, speed: 6, path: [[0.3, 0.2], [0.75, 0.55], [0.2, 0.85], [0.6, 0.95]] },
};
const GUTTER_KEYS = Object.keys(GUTTER) as GutterKey[];
const LANE: Accent = { kind: 'shortRod', size: 21, color: '#C98B6B', seed: 47, speed: 11, path: [[0, 0.45], [1, 0.3], [0.08, 0.75], [0.92, 0.6]] };
/** Below this width the gutters are too narrow; the back-link lane is used instead. */
const GUTTER_MIN = 1240;
/** Lane limits: shortest usable band, widest run. */
const LANE_MIN_H = 40;
const LANE_MIN_W = 96;
const LANE_MAX_W = 360;
const TURN_S = 1.6;

/** Visible reach from the pivot (shape units), appendages included. */
function reachOf(kind: MicrobeKind, s: number) {
  if (kind === 'hairy') return s * 1.58;
  if (kind === 'chain') return s * 4.9;
  if (kind === 'flagellate') return s * 2.5; // pivot at the visible centre (tails included)
  return s * 1.28;
}
/** Flagellates pivot at the centre of body + tails, not the body. */
const pivotShift = (kind: MicrobeKind, s: number) => (kind === 'flagellate' ? s * 1.45 : 0);
const swims = (kind: MicrobeKind) => kind === 'shortRod' || kind === 'flagellate';

const mixWhite = (hex: string, k: number) => {
  const [r, g, b] = hexToRgb(hex);
  const c = (v: number) => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
};

/** Dotted nucleoid loop (rods and round forms), seeded so each organism differs. */
function nucleoid(kind: MicrobeKind, s: number, seed: number) {
  if (kind === 'chain') return null;
  const rx = kind === 'hairy' ? s * 0.42 : s * 0.46;
  const ry = kind === 'hairy' ? s * 0.36 : s * 0.15;
  const pts: string[] = [];
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const w = 1 + 0.16 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 5 + seed * 1.7);
    pts.push(`${(Math.cos(a) * rx * w).toFixed(2)} ${(Math.sin(a) * ry * w).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

/** One enlarged, in-focus organism (viewBox centred on its pivot). */
function FocusedMicrobe({ a, size, theme, uid }: { a: Accent; size: number; theme: ThemeName; uid: string }) {
  const svg = useMemo(() => shapeToSvg(shapeOf({ kind: a.kind, size, shapeSeed: a.seed })), [a.kind, size, a.seed]);
  const R = Math.ceil(reachOf(a.kind, size) * 1.04);
  const rim = rimColor(a.color, theme);
  const band = mixWhite(a.color, theme === 'dark' ? 0.35 : 0.5);
  const clip = `${uid}-clip`;
  const halo = `${uid}-halo`;
  const nuc = nucleoid(a.kind, size, a.seed);
  return (
    <svg width={R * 2} height={R * 2} viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`} focusable="false" className="ambient-svg">
      <defs>
        <clipPath id={clip}>
          {svg.bodies.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </clipPath>
        {theme === 'dark' ? (
          <radialGradient id={halo}>
            <stop offset="0" stopColor={a.color} stopOpacity="0.28" />
            <stop offset="1" stopColor={a.color} stopOpacity="0" />
          </radialGradient>
        ) : null}
      </defs>
      {theme === 'dark' ? <circle r={R * 0.92} fill={`url(#${halo})`} /> : null}
      <g transform={`translate(${pivotShift(a.kind, size).toFixed(2)} 0)`}>
        {svg.strands.map((s, i) => (
          <path key={`s${i}`} d={s.d} fill="none" stroke={rim} strokeWidth={s.width * (size > 12 ? 1.25 : 1)} strokeLinecap="round" />
        ))}
        {svg.bodies.map((d, i) => (
          <path key={`b${i}`} d={d} fill={a.color} />
        ))}
        <g clipPath={`url(#${clip})`}>
          {svg.bodies.map((d, i) => (
            <path key={`m${i}`} d={d} fill="none" stroke={band} strokeOpacity={0.6} strokeWidth={Math.max(2.4, size * (a.kind === 'chain' ? 0.5 : 0.36))} />
          ))}
        </g>
        {nuc ? <path d={nuc} fill="none" stroke={rim} strokeOpacity={0.7} strokeWidth={Math.max(0.9, size * 0.06)} strokeDasharray="1.6 1.8" strokeLinecap="round" /> : null}
        {svg.bodies.map((d, i) => (
          <path key={`r${i}`} d={d} fill="none" stroke={rim} strokeWidth={Math.max(1.1, size * 0.075)} />
        ))}
      </g>
    </svg>
  );
}

interface Placed {
  key: string;
  a: Accent;
  size: number;
  R: number;
  /** Generated @keyframes body, the still first pose and the loop length (s). */
  frames: string;
  rest: string;
  dur: number;
}

const f1 = (n: number) => n.toFixed(1);

/** Run-and-tumble keyframes inside a W×H zone (px) for one organism. */
function plan(key: string, a: Accent, size: number, W: number, H: number): Placed | null {
  const r = reachOf(a.kind, size);
  const R = Math.ceil(r * 1.04);
  const fw = W - 2 * r;
  const fh = H - 2 * r;
  if (fw < 16 || fh < 0) return null;
  const pts = a.path.map(([u, v]) => [r + u * fw, r + v * fh] as [number, number]);
  const n = pts.length;
  const swim = swims(a.kind);
  // Heading of each run (deg), unwrapped so every turn goes the short way round.
  const head: number[] = [];
  for (let i = 0; i < n; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % n];
    let h = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
    if (i > 0) {
      while (h - head[i - 1] > 180) h -= 360;
      while (h - head[i - 1] < -180) h += 360;
    }
    head.push(h);
  }
  // The loop ends turned back to the first heading (±360°, the same pose).
  let close = head[0];
  while (close - head[n - 1] > 180) close -= 360;
  while (close - head[n - 1] < -180) close += 360;
  const runs = pts.map(([x0, y0], i) => Math.max(3, Math.hypot(pts[(i + 1) % n][0] - x0, pts[(i + 1) % n][1] - y0) / a.speed));
  const total = runs.reduce((s, t) => s + t, 0) + (swim ? TURN_S * n : 0);
  // Round forms turn slowly as they drift; chains sway; neither steers.
  const rot = (i: number) => {
    if (swim) return i === n ? close : head[i];
    if (a.kind === 'chain') return i === n ? 0 : [0, 18, -12, 8, -6][i % 5];
    return (360 / n) * i;
  };
  const tf = (x: number, y: number, deg: number) => `translate3d(${f1(x - R)}px, ${f1(y - R)}px, 0) rotate(${f1(deg)}deg)`;
  const pct = (s: number) => `${((s / total) * 100).toFixed(3)}%`;
  const stops: string[] = [];
  let t = 0;
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i];
    const [nx, ny] = pts[(i + 1) % n];
    stops.push(`${pct(t)} { transform: ${tf(x, y, rot(i))}; animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1); }`);
    t += runs[i];
    if (swim) {
      // Arrive, then tumble in place to the next heading.
      stops.push(`${pct(t)} { transform: ${tf(nx, ny, rot(i))}; animation-timing-function: cubic-bezier(0.4, 0, 0.3, 1); }`);
      t += TURN_S;
    }
  }
  stops.push(`100% { transform: ${tf(pts[0][0], pts[0][1], rot(n))}; }`);
  return { key, a, size, R, frames: stops.join('\n'), rest: tf(pts[0][0], pts[0][1], rot(0)), dur: total };
}

type Box = { left: number; top: number; width: number; height: number };

/**
 * Lane beside the back link (<1240 px), in shell coordinates: from the header's
 * bottom edge to just above the first content block, right of the link. Null
 * when the page does not start with a back link or the band is too small.
 */
function measureLane(shell: HTMLElement): Box | null {
  const main = shell.querySelector('main');
  const back = main?.querySelector<HTMLElement>('.catalog-back');
  if (!main || !back) return null;
  const br = back.getBoundingClientRect();
  const first = main.querySelector<HTMLElement>('h1, .eyebrow');
  if (first && first.getBoundingClientRect().top < br.top) return null;
  const row = back.parentElement && back.parentElement !== main && back.parentElement.tagName === 'P' ? back.parentElement : back;
  const sib = row.nextElementSibling as HTMLElement | null;
  const sr = shell.getBoundingClientRect();
  const shellTop = sr.top + window.scrollY; // page y of the shell
  const top = Math.max(0, headerControlsBottom() + 8 - shellTop);
  const bottom = (sib ? sib.getBoundingClientRect().top : br.bottom + 24) - sr.top - 10;
  const left = br.right - sr.left + 24;
  // Stay near the link on wide tablets: a short lane keeps the runs brief and the drift visible.
  const box = { left, top, width: Math.min(LANE_MAX_W, sr.width - 12 - left), height: bottom - top };
  return box.width >= LANE_MIN_W && box.height >= LANE_MIN_H ? box : null;
}

/**
 * Bottom of the fixed header's visible controls at rest (page y). The header box
 * is padded taller than its controls on narrow phones; the band below the last
 * control row is free. Measured relative to the header, so a header that is
 * hidden by scrolling still reports its resting position.
 */
function headerControlsBottom() {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!header) return 72;
  const hr = header.getBoundingClientRect();
  let bottom = 0;
  header.querySelectorAll<HTMLElement>('a, button, img, svg').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) bottom = Math.max(bottom, r.bottom - hr.top);
  });
  return bottom || header.offsetHeight;
}

export function AmbientAccents() {
  const { theme } = usePrefs();
  const uid = 'amb' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const ref = useRef<HTMLDivElement>(null);
  const zoneRefs = useRef<Partial<Record<GutterKey, HTMLDivElement | null>>>({});
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [lane, setLane] = useState<Box | null>(null);

  useEffect(() => {
    const root = ref.current;
    const shell = root?.parentElement;
    if (!root || !shell) return;
    let raf = 0;
    let last = '';
    const measure = () => {
      raf = 0;
      const out: Placed[] = [];
      for (const key of GUTTER_KEYS) {
        const z = zoneRefs.current[key];
        if (!z || z.clientWidth === 0) continue; // hidden below GUTTER_MIN
        const p = plan(key, GUTTER[key], GUTTER[key].size, z.clientWidth, z.clientHeight);
        if (p) out.push(p);
      }
      const laneBox = window.innerWidth < GUTTER_MIN ? measureLane(shell) : null;
      if (laneBox) {
        const size = Math.max(12, Math.min(LANE.size, (laneBox.height / 2 - 2) / 1.28));
        const p = plan('lane', LANE, size, laneBox.width, laneBox.height);
        if (p) out.push(p);
      }
      const sig = JSON.stringify([out.map((p) => [p.key, p.rest, p.dur.toFixed(2)]), laneBox && Object.values(laneBox).map(Math.round)]);
      if (sig === last) return;
      last = sig;
      setLane(laneBox);
      setPlaced(out);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    const ro = new ResizeObserver(schedule);
    ro.observe(shell);
    const main = shell.querySelector('main');
    if (main) ro.observe(main);
    schedule();
    return () => {
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const css = placed.map((p) => `@keyframes ${uid}-${p.key} {\n${p.frames}\n}`).join('\n');
  const organism = (p: Placed) => (
    <span
      key={p.key}
      className="ambient-organism"
      data-kind={p.a.kind}
      style={{
        width: p.R * 2,
        height: p.R * 2,
        transform: p.rest,
        animationName: `${uid}-${p.key}`,
        animationDuration: `${p.dur.toFixed(2)}s`,
        // Start part-way through the loop so nothing waits at rest on arrival.
        animationDelay: `${(-p.dur * ((p.a.seed * 0.137) % 1)).toFixed(2)}s`,
      }}
    >
      <span className={`ambient-bob${swims(p.a.kind) ? ' ambient-bob-swim' : ''}`} style={{ animationDelay: `${-(p.a.seed % 7)}s` }}>
        <FocusedMicrobe a={p.a} size={p.size} theme={theme} uid={`${uid}-${p.key}`} />
      </span>
    </span>
  );
  const byKey = (k: string) => placed.find((p) => p.key === k);
  const laneOrg = byKey('lane');

  return (
    <div ref={ref} className="ambient" aria-hidden="true" data-ambient-count={placed.length}>
      {css ? <style>{css}</style> : null}
      {GUTTER_KEYS.map((k) => {
        const p = byKey(k);
        return (
          <div
            key={k}
            ref={(el) => {
              zoneRefs.current[k] = el;
            }}
            className={`ambient-zone ambient-zone-${k}`}
          >
            {p ? organism(p) : null}
          </div>
        );
      })}
      {lane && laneOrg ? (
        <div className="ambient-lane" style={{ left: lane.left, top: lane.top, width: lane.width, height: lane.height }}>
          {organism(laneOrg)}
        </div>
      ) : null}
    </div>
  );
}
