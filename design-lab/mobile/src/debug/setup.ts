/**
 * App-side debug logging. Only loaded when DEBUG_BUILD is true (see
 * app/_layout.tsx), so store builds never contain this module, and their
 * `dlog.*` calls are stripped by plugins/babel-strip-debug.cjs.
 *
 * Sinks: Metro's console (always, in dev) and a batched POST to the local
 * log collector (design-lab/tools/debug-collector.mjs, port 8199). On the
 * Android emulator run `adb reverse tcp:8199 tcp:8199` first.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import {
  configureDebug, debugConfig, dlog, safePath, sinceStartMs, PERF_BUDGET_MS,
  type DebugArea, type DebugEntry, type DebugSetting,
} from '@rb-lab/shared/src/debug/logger';

const STORE_KEY = 'rb-debug-config';
const COLLECTOR = (process.env.EXPO_PUBLIC_RB_DEBUG_COLLECTOR || 'http://127.0.0.1:8199').replace(/\/$/, '');
// This module only exists in debug builds, so logging starts on (Info); Settings can change it.
const DEFAULT: { level: DebugSetting; mutedAreas: DebugArea[] } = { level: 'info', mutedAreas: [] };

// ------------------------------------------------------------------ sinks

const consoleSink = (e: DebugEntry) => {
  const line = `[rb ${e.level} ${e.area}] ${e.event}${e.ms !== undefined ? ` ${e.ms}ms` : ''}`;
  const fn = e.level === 'error' ? console.error : e.level === 'warn' ? console.warn : console.log;
  fn(line, e.data ?? '');
};

let queue: DebugEntry[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let collectorDown = false;
const realFetch: typeof fetch = globalThis.fetch.bind(globalThis);

function flush() {
  timer = undefined;
  if (!queue.length) return;
  const batch = queue; queue = [];
  realFetch(`${COLLECTOR}/log`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(batch) })
    .then(() => { collectorDown = false; })
    .catch(() => { collectorDown = true; }); // collector not running: entries still reach the console
}
const collectorSink = (e: DebugEntry) => {
  if (collectorDown && queue.length > 200) return;
  queue.push(e);
  if (queue.length >= 25) flush();
  else if (!timer) timer = setTimeout(flush, 1500);
};

// --------------------------------------------------------- instrumentation

function instrumentFetch() {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith(COLLECTOR)) return realFetch(input, init);
    const method = (init?.method || 'GET').toUpperCase();
    const path = safePath(url);
    const start = performance.now();
    try {
      const res = await realFetch(input, init);
      dlog.timed('api', `${method} ${path}`, performance.now() - start,
        { status: res.status, requestId: res.headers.get('x-request-id') ?? undefined }, PERF_BUDGET_MS.api);
      if (!res.ok) dlog.warn('api', 'http-error', { method, path, status: res.status });
      return res;
    } catch (err) {
      dlog.error('api', 'network-error', { method, path, kind: err instanceof Error ? err.name : 'unknown' });
      throw err;
    }
  }) as typeof fetch;
}

function instrumentErrors() {
  const g = globalThis as unknown as {
    ErrorUtils?: { getGlobalHandler: () => (e: unknown, fatal?: boolean) => void; setGlobalHandler: (h: (e: unknown, fatal?: boolean) => void) => void };
    HermesInternal?: { enablePromiseRejectionTracker?: (o: object) => void };
  };
  const previous = g.ErrorUtils?.getGlobalHandler();
  g.ErrorUtils?.setGlobalHandler((error, fatal) => {
    // Error messages can quote user input, so only the type and first stack frame are kept.
    const e = error instanceof Error ? error : new Error(String(error));
    dlog.error('app', fatal ? 'fatal-error' : 'error', { kind: e.name, at: e.stack?.split('\n')[1]?.trim().slice(0, 160) });
    flush();
    previous?.(error, fatal);
  });
  g.HermesInternal?.enablePromiseRejectionTracker?.({
    allRejections: true,
    onUnhandled: (_id: number, rejection: unknown) => {
      dlog.error('app', 'unhandled-promise', { kind: rejection instanceof Error ? rejection.name : typeof rejection });
    },
  });
}

// ------------------------------------------------------------------ public

let started = false;
export function startDebug() {
  if (started) return;
  started = true;
  // Defaults apply at once so start-up steps are logged; the saved switch follows.
  configureDebug({
    ...DEFAULT,
    platform: `${Platform.OS} ${Platform.Version}`,
    build: `${Constants.expoConfig?.version ?? '?'}${__DEV__ ? '-dev' : '-preview'}`,
    sinks: __DEV__ ? [consoleSink, collectorSink] : [collectorSink],
  });
  void AsyncStorage.getItem(STORE_KEY).then((s) => { if (s) configureDebug(JSON.parse(s)); }).catch(() => {});
  instrumentFetch();
  instrumentErrors();
  dlog.info('app', 'start', { sinceJsStartMs: sinceStartMs() });
  AppState.addEventListener('change', (state) => dlog.info('app', state === 'active' ? 'foreground' : 'background', { status: state }));
}

/** Persisted switch for Settings → Reviewer tools → Debug logging. */
export function useDebugSettings() {
  const [state, setState] = useState(() => ({ level: debugConfig().level, mutedAreas: [...debugConfig().mutedAreas] }));
  useEffect(() => {
    const cur = debugConfig();
    setState({ level: cur.level, mutedAreas: [...cur.mutedAreas] });
  }, []);
  const update = (next: { level: DebugSetting; mutedAreas: DebugArea[] }) => {
    configureDebug(next);
    setState(next);
    void AsyncStorage.setItem(STORE_KEY, JSON.stringify(next)).catch(() => {});
    dlog.info('app', 'debug-settings', { level: next.level, count: next.mutedAreas.length });
  };
  return { ...state, update, collector: COLLECTOR };
}
