/**
 * Kit finder definition loader. Starts from the bundled placeholder
 * (KIT_FINDER_V0) so the flow always works offline, then — when the app is
 * connected to a backend (EXPO_PUBLIC_RB_API_BASE) — asks `GET /v1/kit-finder`
 * for the current published version and uses it only if it validates.
 * The fetched copy is kept in memory for the session. No answers are sent.
 */
import { useEffect, useState } from 'react';
import { KIT_FINDER_V0, parseKitFinderDefinition, type KitFinderDefinition } from '@rb-lab/shared';

let cached: KitFinderDefinition | null = null;

export function useKitFinderDefinition(): { def: KitFinderDefinition; source: 'bundled' | 'server' } {
  const [def, setDef] = useState<KitFinderDefinition>(cached ?? KIT_FINDER_V0);
  useEffect(() => {
    const base = process.env.EXPO_PUBLIC_RB_API_BASE;
    if (cached || !base) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    fetch(`${base.replace(/\/$/, '')}/v1/kit-finder`, { signal: ctrl.signal, headers: { accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const parsed = parseKitFinderDefinition(json);
        if (parsed) { cached = parsed; setDef(parsed); }
      })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, []);
  return { def, source: def === KIT_FINDER_V0 ? 'bundled' : 'server' };
}
