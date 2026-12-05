import { createStore } from 'zustand/vanilla';
import type { ConsentState } from '@ffapp/contracts';

export interface ConsentStoreState extends ConsentState {
  setConsent: (partial: Partial<Omit<ConsentState, 'essential' | 'updated_at'>>) => void;
  acceptAll: () => void;
  rejectNonEssential: () => void;
}

/**
 * Default-off consent store enforcing zero pre-consent telemetry or ads (NFR-PRV-001).
 */
export function createConsentStore(initial?: Partial<ConsentState>) {
  return createStore<ConsentStoreState>((set) => ({
    essential: true,
    analytics: initial?.analytics ?? false,
    replay: initial?.replay ?? false,
    advertising: initial?.advertising ?? false,
    updated_at: initial?.updated_at,
    setConsent: (partial) =>
      set((prev) => ({
        ...prev,
        ...partial,
        essential: true,
        updated_at: new Date().toISOString(),
      })),
    acceptAll: () =>
      set({
        essential: true,
        analytics: true,
        replay: true,
        advertising: true,
        updated_at: new Date().toISOString(),
      }),
    rejectNonEssential: () =>
      set({
        essential: true,
        analytics: false,
        replay: false,
        advertising: false,
        updated_at: new Date().toISOString(),
      }),
  }));
}
