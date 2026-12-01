import { useCallback, useEffect, useRef, useState } from 'react';
import type { CatalogSource } from './source';

type ReadState<T> = { s: 'loading' } | { s: 'ok'; data: T } | { s: 'error'; message: string };
type Snapshot<T> = { source: CatalogSource | null; key: string; state: ReadState<T> };

/** Keep a usable result for this source and resource until a newer read succeeds. */
export function useCatalogueResource<T>({
  source, key, read, initial, active, revision, lastCheck,
}: {
  source: CatalogSource | null;
  key: string;
  read: ((source: CatalogSource) => Promise<T>) | null;
  initial?: T;
  active: boolean;
  revision: number | null;
  lastCheck: number | null;
}): [ReadState<T>, () => void] {
  const [snapshot, setSnapshot] = useState<Snapshot<T>>(() => ({
    source, key, state: initial === undefined ? { s: 'loading' } : { s: 'ok', data: initial },
  }));
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  const readRef = useRef(read);
  readRef.current = read;
  const canRead = Boolean(read);
  const connected = source?.mode === 'connected';
  const readRevision = connected ? revision : null;
  // Availability can change when a reservation expires, without a catalogue edit.
  const readCheck = connected ? lastCheck : null;

  useEffect(() => {
    const load = readRef.current;
    if (!active || !source || !load) return;
    let current = true;
    setSnapshot(previous => previous.source === source && previous.key === key && previous.state.s === 'ok'
      ? previous : { source, key, state: { s: 'loading' } });
    void load(source).then(data => {
      if (current) setSnapshot({ source, key, state: { s: 'ok', data } });
    }, (error: unknown) => {
      if (!current) return;
      const message = error instanceof Error && error.message ? error.message : 'The catalogue is temporarily unavailable.';
      setSnapshot(previous => previous.source === source && previous.key === key && previous.state.s === 'ok'
        ? previous : { source, key, state: { s: 'error', message } });
    });
    return () => { current = false; };
  }, [source, key, canRead, active, readRevision, readCheck, attempt]);

  return [snapshot.source === source && snapshot.key === key ? snapshot.state : { s: 'loading' }, retry];
}
