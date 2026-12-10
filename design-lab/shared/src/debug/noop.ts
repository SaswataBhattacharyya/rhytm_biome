/**
 * Store-build stand-in for ./logger: same exports, no behaviour, no data
 * handling. Metro swaps it in for production bundles unless
 * EXPO_PUBLIC_RB_DEBUG=1 (design-lab/mobile/metro.config.js), so store builds
 * contain no logger or redaction code. `dlog.*` calls are stripped as well.
 */
import type { DebugArea, DebugConfig, DebugLevel } from './logger';

export type { DebugArea, DebugConfig, DebugEntry, DebugLevel, DebugSetting } from './logger';
export const DEBUG_AREAS: readonly DebugArea[] = [];
export const REDACTED = '';
export const PERF_BUDGET_MS = { tap: 100, tab: 150, screen: 300, api: 500, kitFinderStep: 200, checkinSaved: 100 } as const;
const noop = () => {};
export const configureDebug = noop as (next: Partial<DebugConfig>) => void;
export const debugConfig = (): Readonly<DebugConfig> => ({ level: 'off', mutedAreas: [], sinks: [] });
export const setDebugScreen = noop as (name: string | undefined) => void;
export const debugEnabledFor = (_level: DebugLevel, _area: DebugArea) => false;
export const sinceStartMs = () => 0;
export const safePath = (url: string) => url;
export const redact = (data: unknown) => data;
export const dlog = { debug: noop, info: noop, warn: noop, error: noop, timed: noop } as Record<'debug' | 'info' | 'warn' | 'error' | 'timed', (...args: unknown[]) => void>;
