/**
 * Rhythm Biome debug logger, shared by the app, the website and the API.
 *
 * - Levels: debug (every step) < info (actions, results) < warn < error.
 * - Areas can be switched separately ("only cart, in full detail").
 * - Personal data is removed before an entry is kept or sent: see `redact`.
 * - The logger does nothing until `configureDebug` turns it on. Store builds
 *   never turn it on, and their build step strips `dlog.*` calls entirely
 *   (design-lab/mobile/plugins/babel-strip-debug.cjs).
 *
 * This file has no imports so it can be tested directly with Node.
 */

export type DebugLevel = 'debug' | 'info' | 'warn' | 'error';
export type DebugSetting = 'off' | DebugLevel;
export const DEBUG_AREAS = [
  'app', 'nav', 'api', 'kit-finder', 'checkin', 'cart', 'checkout', 'auth', 'catalog', 'care', 'images', 'perf',
] as const;
export type DebugArea = (typeof DEBUG_AREAS)[number];

export interface DebugEntry {
  t: string; // ISO time
  level: DebugLevel;
  area: DebugArea;
  event: string;
  ms?: number;
  data?: Record<string, unknown>;
  screen?: string;
  platform?: string;
  build?: string;
  session?: string;
}

export interface DebugConfig {
  level: DebugSetting;
  /** Areas switched off; every other area logs. */
  mutedAreas: DebugArea[];
  platform?: string;
  build?: string;
  /** Receives every kept entry (console, collector batcher, …). */
  sinks: ((entry: DebugEntry) => void)[];
}

const RANK: Record<DebugSetting, number> = { debug: 0, info: 1, warn: 2, error: 3, off: 9 };

// ---------------------------------------------------------------- redaction

/** Keys whose values are always dropped, whatever their content. */
const DROP_KEY = /^(.*(password|passcode|secret|token|cookie|authorization|auth|session_?key|otp|pin)|name|first_?name|last_?name|full_?name|email|e_?mail|phone|mobile|address|address_?line\d?|street|city|postcode|post_?code|zip|pincode|dob|birth_?date|date_?of_?birth|note|notes|comment|comments|text|free_?text|message|body|mood|moods|feeling|answer|answers|value|values|symptom|symptoms|report|report_?content|result_?text|card|card_?number|upi|vpa|ip)$/i;
/** Keys that are always safe to keep as-is (ids, codes, counts, timings). */
const KEEP_KEY = /(^|_)(id|ids|code|status|method|path|route|screen|from|to|area|step|index|count|ms|duration|level|kind|type|source|target|version|build|platform|ok|cached|attempt|size|bytes)$|Id$|Ids$/;

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE = /(?:\+?\d[\s-]?){8,14}\d/g;
const BEARER = /\b(bearer|basic)\s+[A-Za-z0-9._~+/=-]+/gi;
const JWT = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;

export const REDACTED = '[removed]';

function cleanString(s: string): string {
  return s.replace(JWT, REDACTED).replace(BEARER, REDACTED).replace(EMAIL, REDACTED).replace(PHONE, REDACTED);
}

/** Strip a URL to origin-less path, dropping the query and fragment (they can hold personal data). */
export function safePath(url: string): string {
  const noQuery = url.split(/[?#]/)[0];
  return cleanString(noQuery.replace(/^[a-z]+:\/\/[^/]+/i, '') || '/');
}

/** Returns a copy of `data` with personal data removed. Never throws. */
export function redact(data: unknown, depth = 0): unknown {
  if (data == null || typeof data === 'number' || typeof data === 'boolean') return data;
  if (typeof data === 'string') return cleanString(data);
  if (depth > 4) return REDACTED;
  if (Array.isArray(data)) return data.slice(0, 50).map((v) => redact(v, depth + 1));
  if (typeof data === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      if (KEEP_KEY.test(key) && (typeof value !== 'object' || value === null || Array.isArray(value))) {
        out[key] = typeof value === 'string' ? cleanString(value) : Array.isArray(value) ? redact(value, depth + 1) : value;
      } else if (DROP_KEY.test(key)) {
        out[key] = REDACTED;
      } else {
        out[key] = redact(value, depth + 1);
      }
    }
    return out;
  }
  return REDACTED; // functions, symbols, …
}

// ------------------------------------------------------------------- logger

let config: DebugConfig = { level: 'off', mutedAreas: [], sinks: [] };
let screen: string | undefined;
const session = Math.random().toString(36).slice(2, 10);
const t0 = Date.now();

/** Milliseconds since the JS bundle started (the logger loads first). */
export function sinceStartMs(): number { return Date.now() - t0; }

export function configureDebug(next: Partial<DebugConfig>): void {
  config = { ...config, ...next };
}
export function debugConfig(): Readonly<DebugConfig> { return config; }
export function setDebugScreen(name: string | undefined): void { screen = name; }

export function debugEnabledFor(level: DebugLevel, area: DebugArea): boolean {
  return RANK[level] >= RANK[config.level] && !config.mutedAreas.includes(area);
}

function write(level: DebugLevel, area: DebugArea, event: string, data?: Record<string, unknown>, ms?: number): void {
  if (!debugEnabledFor(level, area)) return;
  try {
    const entry: DebugEntry = {
      t: new Date().toISOString(), level, area, event,
      ...(ms !== undefined ? { ms: Math.round(ms) } : {}),
      ...(data ? { data: redact(data) as Record<string, unknown> } : {}),
      screen, platform: config.platform, build: config.build, session,
    };
    for (const sink of config.sinks) {
      try { sink(entry); } catch { /* a broken sink must never break the app */ }
    }
  } catch { /* never throw from logging */ }
}

/** Performance budgets (ms) from DEVICE_DEBUG_PLAN §4; over-budget steps get a `perf` warning. */
export const PERF_BUDGET_MS = { tap: 100, tab: 150, screen: 300, api: 500, kitFinderStep: 200, checkinSaved: 100 } as const;

export const dlog = {
  debug: (area: DebugArea, event: string, data?: Record<string, unknown>) => write('debug', area, event, data),
  info: (area: DebugArea, event: string, data?: Record<string, unknown>) => write('info', area, event, data),
  warn: (area: DebugArea, event: string, data?: Record<string, unknown>) => write('warn', area, event, data),
  error: (area: DebugArea, event: string, data?: Record<string, unknown>) => write('error', area, event, data),
  /** A timed step: logs at info with its duration, plus a perf warning when over `budget`. */
  timed: (area: DebugArea, event: string, ms: number, data?: Record<string, unknown>, budget?: number) => {
    write('info', area, event, data, ms);
    if (budget !== undefined && ms > budget) write('warn', 'perf', 'over-budget', { area, step: event, budget }, ms);
  },
};
