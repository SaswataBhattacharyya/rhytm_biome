'use client';

/**
 * Preview-only browser storage for the synthetic (fixture) website: saved
 * addresses, discount codes, and profile details. Nothing here is sent to a
 * server. The connected API replaces all three.
 */
import { configureCouponSource, configureFixtureAddressStore, SAMPLE_COUPONS, type Address, type Coupon } from '@rb-lab/shared';

const COUPONS = 'rb-preview-coupons';
const addressKey = (userId: string) => `rb-preview-addresses:${userId}`;

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
}

export const loadCoupons = (): Coupon[] => read<Coupon[]>(COUPONS, [...SAMPLE_COUPONS]);
export const saveCoupons = (list: Coupon[]) => write(COUPONS, list);

let registered = false;
export function registerPreviewStores() {
  if (registered || typeof window === 'undefined') return;
  registered = true;
  configureCouponSource(loadCoupons);
  configureFixtureAddressStore({
    load: (userId) => read<Address[]>(addressKey(userId), []),
    save: (userId, list) => write(addressKey(userId), list),
  });
}

// ------------------------------------------------------------ profile

export interface ProfileDetails {
  fullName: string;
  phone: string;
  dob: string;
  gender: '' | 'female' | 'male' | 'non-binary' | 'prefer-not';
  country: string;
  state: string;
  city: string;
}
export const EMPTY_PROFILE: ProfileDetails = { fullName: '', phone: '', dob: '', gender: '', country: 'India', state: '', city: '' };
const profileKey = (userId: string) => `rb-preview-profile:${userId}`;
export const loadProfile = (userId: string): ProfileDetails => ({ ...EMPTY_PROFILE, ...read<Partial<ProfileDetails>>(profileKey(userId), {}) });
export const saveProfile = (userId: string, p: ProfileDetails) => write(profileKey(userId), p);

// ------------------------------------------------------------ settings

export interface PreviewSettings {
  notify: { orders: boolean; reports: boolean; checkins: boolean; offers: boolean };
  channels: { email: boolean; sms: boolean; whatsapp: boolean };
  language: 'en' | 'hi' | 'bn';
}
export const DEFAULT_SETTINGS: PreviewSettings = {
  notify: { orders: true, reports: true, checkins: false, offers: false },
  channels: { email: true, sms: true, whatsapp: false },
  language: 'en',
};
const settingsKey = (userId: string) => `rb-preview-settings:${userId}`;
export const loadSettings = (userId: string): PreviewSettings => {
  const s = read<Partial<PreviewSettings>>(settingsKey(userId), {});
  return { ...DEFAULT_SETTINGS, ...s, notify: { ...DEFAULT_SETTINGS.notify, ...s.notify }, channels: { ...DEFAULT_SETTINGS.channels, ...s.channels } };
};
export const saveSettings = (userId: string, s: PreviewSettings) => write(settingsKey(userId), s);

// ------------------------------------------------------------ avatar

/** A chosen preset or an uploaded photo (resized in the browser to 192px). */
export type AvatarChoice = { kind: 'preset'; id: string } | { kind: 'photo'; dataUrl: string } | null;
const avatarKey = (userId: string) => `rb-preview-avatar:${userId}`;
export const AVATAR_EVENT = 'rb-avatar-change';
export const loadAvatar = (userId: string): AvatarChoice => read<AvatarChoice>(avatarKey(userId), null);
export function saveAvatar(userId: string, choice: AvatarChoice) {
  if (typeof window === 'undefined') return;
  if (choice) write(avatarKey(userId), choice);
  else { try { window.localStorage.removeItem(avatarKey(userId)); } catch { /* blocked */ } }
  window.dispatchEvent(new Event(AVATAR_EVENT));
}
