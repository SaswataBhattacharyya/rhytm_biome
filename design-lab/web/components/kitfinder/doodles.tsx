/**
 * Kit finder doodles: one small illustrated scene per question, which
 * changes with the chosen answer. PLACEHOLDERS. Each scene is a plain SVG
 * component in `SCENES`, keyed by question id, so hand-drawn artwork can
 * replace any one of them without touching the questionnaire. Motion lives
 * in globals.css (.kfd-*): an idle float, plus a pop and a burst whenever
 * the answer changes (the parent remounts the scene with a new key).
 */
import type { ReactNode } from 'react';

type Scene = (option: string | null) => ReactNode;

const INK = 'var(--kfd-ink)';
const TINTS: Record<string, string> = {
  me: '#f3c9a8', couple: '#f2b8c6', baby: '#c9e0f5', pet: '#d9e8c4',
  gut: '#f6d98b', vaginal: '#e6c6ef', intimate: '#f2b8c6', skin: '#f3d1b5', scalp: '#c7dcef',
  yes: '#cfe8d3', no: '#f0d6c8', unsure: '#e4e0f3', skip: '#e4e0f3',
  glp1: '#c9e0f5', protein: '#f6d98b', neither: '#d9e8c4',
  acne: '#f3c0b0', general: '#f3d9bd',
  once: '#f6d98b', track: '#cfe8d3', routine: '#c9e0f5',
  none: '#cfe8d3',
};
export const tintFor = (option: string | null) => (option && TINTS[option]) || '#e3ece6';

const person = (x: number, s = 1, fill = '#fff') => (
  <g transform={`translate(${x} ${120 - 40 * s}) scale(${s})`}>
    <circle cx="0" cy="0" r="16" fill={fill} stroke={INK} strokeWidth="3" />
    <path d="M-26 62c2-26 12-38 26-38s24 12 26 38" fill={fill} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <circle cx="-5" cy="-2" r="2" fill={INK} /><circle cx="5" cy="-2" r="2" fill={INK} />
    <path d="M-5 6q5 4 10 0" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
  </g>
);
const heart = (x: number, y: number, s = 1) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path className="kfd-beat" d="M0 6C-6-2-16 2-12 10 -9 16 0 22 0 22s9-6 12-12C16 2 6-2 0 6z" fill="#e0657e" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
  </g>
);
const question = (x: number, y: number) => (
  <text x={x} y={y} fontSize="44" fontWeight="700" fill={INK} textAnchor="middle" className="kfd-wobble">?</text>
);
const check = (x: number, y: number) => <path d={`M${x - 16} ${y}l11 11 22-24`} stroke="#2f7d55" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />;

export const SCENES: Record<string, Scene> = {
  who: (o) => (
    <g>
      {o === 'couple' ? (<>{person(82)}{person(158)}{heart(120, 54, 1)}</>) : null}
      {o === 'baby' ? (<>{person(100, 1)}<g className="kfd-bob">{person(156, 0.6, '#fff6d8')}</g></>) : null}
      {o === 'pet' ? (
        <g transform="translate(120 128)"><g className="kfd-bob">
          <ellipse cx="0" cy="18" rx="34" ry="26" fill="#fff" stroke={INK} strokeWidth="3" />
          {[-30, -12, 12, 30].map((x, i) => <ellipse key={x} cx={x} cy={i % 3 ? -28 : -14} rx="11" ry="14" fill="#fff" stroke={INK} strokeWidth="3" />)}
        </g></g>
      ) : null}
      {o === 'me' || !o ? (<>{person(120)}{o ? null : question(178, 70)}</>) : null}
    </g>
  ),
  area: (o) => (
    <g transform="translate(120 120)">
      {o === 'gut' || !o ? <path className="kfd-draw" d="M-40-30h70a14 14 0 0 1 0 28h-60a14 14 0 0 0 0 28h62a14 14 0 0 1 0 28H-30" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /> : null}
      {o === 'vaginal' || o === 'intimate' ? (
        <g className="kfd-spin-slow">
          {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="0" cy="-30" rx="16" ry="28" transform={`rotate(${a})`} fill={o === 'intimate' ? '#f7c9d4' : '#ecd5f3'} stroke={INK} strokeWidth="3" />)}
          <circle r="16" fill="#f6d98b" stroke={INK} strokeWidth="3" />
        </g>
      ) : null}
      {o === 'skin' ? (
        <g><circle r="54" fill="#f9e2cf" stroke={INK} strokeWidth="3" /><circle cx="-18" cy="-8" r="4" fill={INK} /><circle cx="18" cy="-8" r="4" fill={INK} />
          <path d="M-16 18q16 14 32 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle className="kfd-twinkle" cx="40" cy="-44" r="6" fill="#fff" stroke={INK} strokeWidth="2" /></g>
      ) : null}
      {o === 'scalp' ? (
        <g><path d="M-50 30a50 50 0 0 1 100 0z" fill="#f9e2cf" stroke={INK} strokeWidth="3" />
          {[-36, -18, 0, 18, 36].map((x) => <path key={x} className="kfd-sway" d={`M${x} ${-Math.sqrt(2500 - x * x) + 32}q8-26-4-44`} stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />)}</g>
      ) : null}
    </g>
  ),
  gut_symptoms: (o) => (
    <g transform="translate(120 132)">
      <ellipse rx="60" ry="48" fill="#fff" stroke={INK} strokeWidth="3" />
      <path d="M-30-6q10-12 20 0t20 0 20 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      {o === 'none' ? check(0, 16) : Array.from({ length: o === 'bloating' || o === 'gas' ? 6 : 3 }, (_, i) => (
        <circle key={i} className="kfd-rise" style={{ animationDelay: `${i * 0.25}s` }} cx={-40 + i * 16} cy={-60} r={5 + (i % 3) * 2} fill="#fff" stroke={INK} strokeWidth="2.4" />
      ))}
    </g>
  ),
  gut_context: (o) => (
    <g transform="translate(120 124)">
      {o === 'protein' ? (
        <g className="kfd-lift"><rect x="-56" y="-8" width="112" height="16" rx="8" fill="#fff" stroke={INK} strokeWidth="3" />
          {[-56, 40].map((x) => <rect key={x} x={x} y="-30" width="16" height="60" rx="6" fill="#f6d98b" stroke={INK} strokeWidth="3" />)}</g>
      ) : o === 'glp1' ? (
        <g transform="rotate(-30)"><rect x="-60" y="-14" width="96" height="28" rx="10" fill="#fff" stroke={INK} strokeWidth="3" />
          <rect x="-30" y="-14" width="30" height="28" fill="#c9e0f5" stroke={INK} strokeWidth="3" /><path d="M36 0h26" stroke={INK} strokeWidth="4" strokeLinecap="round" /></g>
      ) : (
        <path className="kfd-sway" d="M0 50C-40 20-30-40 30-50 40 0 20 40 0 50zM0 50 18-30" fill="#d9e8c4" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      )}
    </g>
  ),
  partner: (o) => (
    <g>{o === 'no' ? heart(120, 96, 2) : (<>{heart(96, 96, 1.6)}{heart(146, 92, 1.6)}</>)}{o === 'skip' ? question(186, 80) : null}</g>
  ),
  after_sex: (o) => (
    <g transform="translate(120 120)">
      <circle r="52" fill="#fff" stroke={INK} strokeWidth="3" />
      <path className="kfd-tick" d="M0 0V-36M0 0l24 12" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      {o === 'yes' ? <circle cx="40" cy="-40" r="10" fill="#e0657e" stroke={INK} strokeWidth="2" /> : null}
      {o === 'unsure' ? question(62, -30) : null}
    </g>
  ),
  partner_test: (o) => <g>{person(90)}{o === 'yes' ? person(160) : o === 'unsure' ? question(160, 110) : null}</g>,
  skin_focus: (o) => (
    <g transform="translate(120 120)">
      <circle r="56" fill="#f9e2cf" stroke={INK} strokeWidth="3" />
      <circle cx="-18" cy="-10" r="4" fill={INK} /><circle cx="18" cy="-10" r="4" fill={INK} />
      <path d="M-16 18q16 12 32 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      {o === 'acne' ? [[-30, 10], [32, 6], [-8, -32], [26, -30]].map(([x, y]) => <circle key={`${x}${y}`} className="kfd-twinkle" cx={x} cy={y} r="4.5" fill="#e07a6a" />) : null}
      {o === 'general' ? [[-60, -50], [64, -40], [54, 54]].map(([x, y]) => <path key={`${x}${y}`} className="kfd-twinkle" d={`M${x} ${y - 10}v20M${x - 10} ${y}h20`} stroke="#d9a23a" strokeWidth="3" strokeLinecap="round" />) : null}
    </g>
  ),
  goal: (o) => (
    <g transform="translate(120 120)">
      <rect x="-64" y="-52" width="128" height="104" rx="14" fill="#fff" stroke={INK} strokeWidth="3" />
      {o === 'track' ? <path className="kfd-draw" d="M-48 30-20 6 4 18 44-28" fill="none" stroke="#2f7d55" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /> : null}
      {o === 'routine' ? <path className="kfd-spin-slow" d="M-24-10a26 26 0 1 1 6 30M-30 24l12-4-4-12" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /> : null}
      {o === 'once' ? <circle className="kfd-beat" r="14" fill="#f6d98b" stroke={INK} strokeWidth="3" /> : null}
      {o === 'unsure' || !o ? question(0, 16) : null}
    </g>
  ),
  safety: (o) => (
    <g transform="translate(120 120)">
      <path d="M0-60 48-42v32C48 22 26 48 0 60-26 48-48 22-48-10v-32z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {o === 'none' ? check(0, 0) : o ? <path d="M0-26v28M0 18v2" stroke="#c2563f" strokeWidth="8" strokeLinecap="round" /> : null}
    </g>
  ),
};

/** Intro and result scene: a friendly microbe. */
const microbe = (
  <g transform="translate(120 120)"><g className="kfd-bob">
    <path d="M-50 0c0-34 24-56 54-52 30 4 50 28 44 56-6 30-34 46-60 40C-38 38-50 22-50 0z" fill="#dfe9e1" stroke={INK} strokeWidth="3" />
    <circle cx="-12" cy="-6" r="5" fill={INK} /><circle cx="14" cy="-6" r="5" fill={INK} />
    <path d="M-10 12q12 10 24 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    {[[-58, -30], [56, -36], [62, 30], [-50, 44]].map(([x, y]) => <circle key={`${x}${y}`} className="kfd-twinkle" cx={x} cy={y} r="5" fill="#f6d98b" stroke={INK} strokeWidth="2" />)}
  </g></g>
);

export function Doodle({ question, option, size = 240 }: { question: string | null; option: string | null; size?: number }) {
  const scene = question ? SCENES[question] : undefined;
  return (
    <svg className="kfd" viewBox="0 0 240 240" width={size} height={size} aria-hidden="true" focusable="false"
      style={{ ['--kfd-tint' as string]: tintFor(option) }}>
      <circle className="kfd-blob" cx="120" cy="124" r="96" fill="var(--kfd-tint)" />
      <g key={`${question}:${option}`} className="kfd-scene">
        {scene ? scene(option) : microbe}
        {option ? (
          <g className="kfd-burst" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return <circle key={i} cx={120 + Math.cos(a) * 100} cy={124 + Math.sin(a) * 100} r="4" fill={INK} style={{ ['--bx' as string]: `${Math.cos(a) * 14}px`, ['--by' as string]: `${Math.sin(a) * 14}px` }} />;
            })}
          </g>
        ) : null}
      </g>
    </svg>
  );
}
