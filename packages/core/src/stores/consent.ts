import { createStore } from 'zustand/vanilla';
import type { ConsentState } from '@ffapp/contracts';

export const CONSENT_STORAGE_KEY = 'ffapp-consent:v1';

export interface ConsentStoreState extends ConsentState {
  decided: boolean;
  setConsent: (partial: Partial<Omit<ConsentState, 'essential' | 'updated_at'>>) => void;
  acceptAll: () => void;
  rejectNonEssential: () => void;
}

/**
 * Default-off consent store enforcing zero pre-consent telemetry or ads (NFR-PRV-001).
 */
export function createConsentStore(initial?: Partial<ConsentState> & { decided?: boolean }) {
  return createStore<ConsentStoreState>((set) => ({
    essential: true,
    analytics: initial?.analytics ?? false,
    replay: initial?.replay ?? false,
    advertising: initial?.advertising ?? false,
    decided: initial?.decided ?? Boolean(initial?.updated_at),
    updated_at: initial?.updated_at,
    setConsent: (partial) =>
      set((prev) => ({
        ...prev,
        ...partial,
        essential: true,
        decided: true,
        updated_at: new Date().toISOString(),
      })),
    acceptAll: () =>
      set({
        essential: true,
        analytics: true,
        replay: true,
        advertising: true,
        decided: true,
        updated_at: new Date().toISOString(),
      }),
    rejectNonEssential: () =>
      set({
        essential: true,
        analytics: false,
        replay: false,
        advertising: false,
        decided: true,
        updated_at: new Date().toISOString(),
      }),
  }));
}

export function hasAnalyticsConsent(state: Pick<ConsentState, 'analytics'>): boolean {
  return state.analytics === true;
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage && typeof window.localStorage.getItem === 'function') {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadConsentFromStorage(): (ConsentState & { decided: boolean }) | null {
  const storage = getSafeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentState> & { decided?: boolean };
    return {
      essential: true,
      analytics: Boolean(parsed.analytics),
      replay: Boolean(parsed.replay),
      advertising: Boolean(parsed.advertising),
      decided: parsed.decided ?? true,
      updated_at: typeof parsed.updated_at === 'string' ? parsed.updated_at : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveConsentToStorage(state: ConsentState & { decided?: boolean }): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({
        essential: true,
        analytics: state.analytics,
        replay: state.replay,
        advertising: state.advertising,
        decided: state.decided ?? true,
        updated_at: state.updated_at ?? new Date().toISOString(),
      }),
    );
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}
