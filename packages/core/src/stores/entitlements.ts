import { createStore } from 'zustand/vanilla';
import type {
  ConsentState,
  RecoveryBannerKind,
  SubscriptionStatus,
  WorkspaceEntitlementResponse,
} from '@ffapp/contracts';

export interface EntitlementStoreState {
  entitlement: WorkspaceEntitlementResponse | null;
  setEntitlement: (next: WorkspaceEntitlementResponse | null) => void;
  clearEntitlement: () => void;
}

/**
 * Unified cross-platform workspace entitlement store shared across Web, Desktop & Mobile (ARC-007).
 */
export function createEntitlementStore(initial?: WorkspaceEntitlementResponse | null) {
  return createStore<EntitlementStoreState>((set) => ({
    entitlement: initial ?? null,
    setEntitlement: (next) => set({ entitlement: next }),
    clearEntitlement: () => set({ entitlement: null }),
  }));
}

export function getRecoveryBannerState(status: SubscriptionStatus): RecoveryBannerKind {
  switch (status) {
    case 'grace_period':
      return 'grace_period';
    case 'on_hold':
      return 'on_hold';
    case 'past_due':
      return 'past_due';
    case 'revoked':
      return 'revoked';
    default:
      return 'none';
  }
}

export interface AdRenderDecision {
  shouldRender: boolean;
  personalized: boolean;
  childDirected: boolean;
  reason: 'ad_free_entitlement' | 'no_entitlement' | 'personalized_consented' | 'non_personalized_fallback' | 'underage_child_directed';
}

/**
 * Evaluates ad slot eligibility honoring ad-free paid entitlements, CMP consent, and COPPA/GDPR-K underage flags (FR-BILL-011/012, ARC-008).
 */
export function shouldRenderAds(
  entitlement: Pick<WorkspaceEntitlementResponse, 'ad_free'> | null,
  consent: Pick<ConsentState, 'advertising'>,
  isUnderage = false,
): AdRenderDecision {
  if (!entitlement) {
    return {
      shouldRender: false,
      personalized: false,
      childDirected: isUnderage,
      reason: 'no_entitlement',
    };
  }
  if (entitlement.ad_free) {
    return {
      shouldRender: false,
      personalized: false,
      childDirected: isUnderage,
      reason: 'ad_free_entitlement',
    };
  }
  if (isUnderage) {
    return {
      shouldRender: true,
      personalized: false,
      childDirected: true,
      reason: 'underage_child_directed',
    };
  }
  if (consent.advertising) {
    return {
      shouldRender: true,
      personalized: true,
      childDirected: false,
      reason: 'personalized_consented',
    };
  }
  return {
    shouldRender: true,
    personalized: false,
    childDirected: false,
    reason: 'non_personalized_fallback',
  };
}
