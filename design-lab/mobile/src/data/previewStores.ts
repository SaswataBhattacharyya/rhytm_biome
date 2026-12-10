/**
 * Preview-only phone storage for the synthetic app: profile details, avatar
 * choice and saved addresses, kept in AsyncStorage. The connected API
 * replaces all of it. Reads are synchronous from a cache that is filled at
 * start-up.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { configureFixtureAddressStore, type Address } from '@rb-lab/shared';

export interface ProfileDetails {
  fullName: string;
  phone: string;
  dob: string;
  gender: '' | 'female' | 'male' | 'non-binary' | 'prefer-not';
  country: string;
  state: string;
  city: string;
  avatar: string | null;
  /** Uploaded photo as a data URI (preview only; the API stores it later). */
  photo: string | null;
}
export const EMPTY_PROFILE: ProfileDetails = { fullName: '', phone: '', dob: '', gender: '', country: 'India', state: '', city: '', avatar: null, photo: null };

const PROFILE = (u: string) => `rb-preview-profile:${u}`;
const ADDRESSES = (u: string) => `rb-preview-addresses:${u}`;
const cache = new Map<string, unknown>();
const listeners = new Set<() => void>();

let hydrated: Promise<void> | null = null;
export function hydratePreviewStores() {
  hydrated ??= (async () => {
    try {
      const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('rb-preview-'));
      const pairs = await AsyncStorage.multiGet(keys);
      for (const [k, v] of pairs) if (v) cache.set(k, JSON.parse(v));
    } catch { /* storage unavailable: memory only */ }
    listeners.forEach((l) => l());
  })();
  return hydrated;
}

function write(key: string, value: unknown) {
  cache.set(key, value);
  void AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => undefined);
  listeners.forEach((l) => l());
}

configureFixtureAddressStore({
  load: (u) => (cache.get(ADDRESSES(u)) as Address[] | undefined) ?? [],
  save: (u, list) => write(ADDRESSES(u), list),
});
void hydratePreviewStores();

export const loadProfile = (u: string): ProfileDetails => ({ ...EMPTY_PROFILE, ...((cache.get(PROFILE(u)) as Partial<ProfileDetails>) ?? {}) });
export const saveProfile = (u: string, p: ProfileDetails) => write(PROFILE(u), p);

/** The stored profile, re-read whenever any preview store changes. */
export function useProfile(userId: string | null): ProfileDetails {
  const [, bump] = useState(0);
  useEffect(() => {
    const l = () => bump((n) => n + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return userId ? loadProfile(userId) : EMPTY_PROFILE;
}
