import { useSyncExternalStore } from 'react';

export const CONSENT_KEY = 'mx-consent';
export const CONSENT_EVENT = 'mx-consent-change';
export const CONSENT_OPEN_EVENT = 'mx-consent-open';
export const CONSENT_VERSION = 1;

export type Consent = { v: number; maps: boolean; at: string };

let cached: { raw: string | null; value: Consent | null } = { raw: null, value: null };

function parse(raw: string | null): Consent | null {
  if (!raw) return null;
  try {
    const c = JSON.parse(raw) as Partial<Consent>;
    if (c.v === CONSENT_VERSION && typeof c.maps === 'boolean') {
      return { v: c.v, maps: c.maps, at: String(c.at || '') };
    }
  } catch {}
  return null;
}

export function readConsent(): Consent | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(CONSENT_KEY);
  } catch {}
  if (raw !== cached.raw) cached = { raw, value: parse(raw) };
  return cached.value;
}

export function saveConsent(maps: boolean) {
  const value: Consent = { v: CONSENT_VERSION, maps, at: new Date().toISOString() };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(value));
  } catch {}
  cached = { raw: JSON.stringify(value), value };
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function openConsentSettings() {
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(CONSENT_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(CONSENT_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

export function useConsent(): Consent | null {
  return useSyncExternalStore(subscribe, readConsent, () => null);
}
