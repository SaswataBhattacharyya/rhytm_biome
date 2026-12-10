import { brandIcons } from './brandGeometry';

export type TestIntroMode = 'interstitial' | 'header' | 'off';
export type TestIntroEntry = 'account' | 'catalogue' | 'report';
export type MotionTest = keyof typeof motionTests;

export const brandMotion = {
  testIntro: 'interstitial' as TestIntroMode, // D1
  testIntroScope: 'account' as TestIntroEntry, // D2: report includes catalogue and account
  webOpening: 'none', // D3: no installed web app or web splash
  nativeOpening: 'cold-start' as 'cold-start' | 'daily', // D4
  launchTagline: 'Your health, in rhythm.', // owner choice 2026-12-10; outline in launchTaglineOutline.ts
  darkSplash: '#0F3D3E', // D5: shared with Expo's system splash
  proteinIcon: 'master' as 'master' | 'off', // D6
  paymentLap: 'standard' as 'standard' | 'calm', // D7
};

export const launchPalette = {
  light: { background: '#F8F9F8', icon: '#94592A', word: '#0F3D3E' },
  dark: { background: brandMotion.darkSplash, icon: '#B87333', word: '#F8F9F8' },
};

export const motionTests = {
  gut: { name: 'Gut', icon: 'gut', background: '#FAD15C', ink: '#B87333' },
  skin: { name: 'Skin', icon: 'skin', background: '#9FB38F', ink: '#0F3D3E' },
  vaginal: { name: 'Vaginal', icon: 'vaginal', background: '#B39ACD', ink: '#5B3F75' },
  protein: { name: 'Protein', icon: 'master', background: '#E7A66C', ink: '#1E242B' },
} as const satisfies Record<string, { name: string; icon: keyof typeof brandIcons; background: string; ink: string }>;

export function motionTest(key: unknown) {
  if (typeof key !== 'string' || !Object.prototype.hasOwnProperty.call(motionTests, key)) return undefined;
  if (key === 'protein' && brandMotion.proteinIcon === 'off') return undefined;
  return motionTests[key as MotionTest];
}

export function includesTestIntro(entry: TestIntroEntry) {
  const scope: TestIntroEntry[] = ['account', 'catalogue', 'report'];
  return scope.indexOf(entry) <= scope.indexOf(brandMotion.testIntroScope);
}

export function testIntroMode(entry: TestIntroEntry, mode: TestIntroMode, motionOff: boolean): TestIntroMode {
  return motionOff || !includesTestIntro(entry) ? 'off' : mode;
}

export function readTestIntro(value: unknown): TestIntroMode | undefined {
  if (!value || typeof value !== 'object' || !('motion' in value) || !value.motion ||
      typeof value.motion !== 'object' || !('testIntro' in value.motion)) return;
  const mode = value.motion.testIntro;
  return mode === 'interstitial' || mode === 'header' || mode === 'off' ? mode : undefined;
}

export async function fetchTestIntro(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, cache: 'no-store', credentials: 'omit' });
  if (!response.ok) return undefined;
  return readTestIntro(await response.json());
}

export function watchTestIntro(url: string, active: () => boolean, onMode: (mode: TestIntroMode) => void) {
  let request: AbortController | undefined;
  const refresh = () => {
    if (!active()) {
      request?.abort();
      return;
    }
    if (request && !request.signal.aborted) return;
    const current = new AbortController();
    request = current;
    const timeout = setTimeout(() => current.abort(), 5000);
    void fetchTestIntro(url, current.signal).then((mode) => {
      if (mode && !current.signal.aborted) onMode(mode);
    }).catch(() => {}).finally(() => {
      clearTimeout(timeout);
      if (request === current) request = undefined;
    });
  };
  const poll = setInterval(refresh, 30_000);
  refresh();
  return { refresh, stop() { clearInterval(poll); request?.abort(); } };
}
