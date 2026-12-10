import * as React from 'react';
import type {
  AdSlotConfigResponse,
  BillingCatalogResponse,
  BillingPortalResponse,
  CheckoutPricingBreakdown,
  CheckoutResponse,
  DevBillingScenario,
  ReferralSummaryResponse,
  RestorePurchasesResponse,
  UserProfile,
  WorkspaceEntitlementResponse,
} from '@ffapp/contracts';
import {
  createFfappI18n,
  loadConsentFromStorage,
  type SupportedLocale,
} from '@ffapp/core';
import { apiRequestJson } from '../lib/http';
import { Button } from './Button';
import { Card } from './SystemStatusDashboard';

export interface BillingMonetizationPanelProps {
  apiBaseUrl: string;
  mode: 'cookie' | 'bearer';
  locale: SupportedLocale;
  user: UserProfile | null;
  accessToken: string | null;
}

export function BillingMonetizationPanel({
  apiBaseUrl,
  mode,
  locale,
  user,
  accessToken,
}: BillingMonetizationPanelProps) {
  const i18n = createFfappI18n(locale);
  const t = i18n.t.bind(i18n);
  const activeWorkspaceId = user?.workspaces[0]?.id ?? null;

  const [catalog, setCatalog] = React.useState<BillingCatalogResponse | null>(null);
  const [entitlement, setEntitlement] = React.useState<WorkspaceEntitlementResponse | null>(null);
  const [referral, setReferral] = React.useState<ReferralSummaryResponse | null>(null);
  const [adConfig, setAdConfig] = React.useState<AdSlotConfigResponse | null>(null);
  const [selectedPlan, setSelectedPlan] = React.useState<string>('pro_monthly');
  const [promoCode, setPromoCode] = React.useState<string>('');
  const [referralInput, setReferralInput] = React.useState<string>('');
  const [currency, setCurrency] = React.useState<string>('USD');
  const [countryCode, setCountryCode] = React.useState<string>('US');
  const [preview, setPreview] = React.useState<CheckoutPricingBreakdown | null>(null);
  const [portalUrls, setPortalUrls] = React.useState<BillingPortalResponse | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const isMountedRef = React.useRef(true);
  React.useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const call = React.useCallback(
    <T,>(path: string, init?: RequestInit) => apiRequestJson<T>(apiBaseUrl, mode, accessToken, path, init),
    [apiBaseUrl, mode, accessToken],
  );

  const loadBillingState = React.useCallback(async () => {
    try {
      const cat = await call<BillingCatalogResponse>(
        `/api/v1/billing/catalog?currency=${encodeURIComponent(currency)}&country=${encodeURIComponent(countryCode)}`,
      );
      if (!isMountedRef.current) return;
      setCatalog(cat);
      if (user && activeWorkspaceId) {
        const consent = loadConsentFromStorage();
        const consentAd = consent?.advertising === true ? 'true' : 'false';
        const [ent, ref, ad] = await Promise.all([
          call<WorkspaceEntitlementResponse>(`/api/v1/workspaces/${activeWorkspaceId}/entitlements`),
          call<ReferralSummaryResponse>('/api/v1/referrals'),
          call<AdSlotConfigResponse>(
            `/api/v1/ads/config?tenant_id=${encodeURIComponent(activeWorkspaceId)}&consent_advertising=${consentAd}`,
          ),
        ]);
        if (!isMountedRef.current) return;
        setEntitlement(ent);
        setReferral(ref);
        setAdConfig(ad);
      }
      setErrorMessage(null);
    } catch (err) {
      if (!isMountedRef.current) return;
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load billing state');
    }
  }, [activeWorkspaceId, call, countryCode, currency, user]);

  React.useEffect(() => {
    void loadBillingState();
  }, [loadBillingState]);

  const handlePreview = async (planCode = selectedPlan) => {
    if (!activeWorkspaceId) return;
    setSelectedPlan(planCode);
    try {
      const data = await call<CheckoutPricingBreakdown>(
        `/api/v1/workspaces/${activeWorkspaceId}/billing/preview`,
        {
          method: 'POST',
          body: JSON.stringify({
            plan_code: planCode,
            promo_code: promoCode.trim() || undefined,
            currency,
            country_code: countryCode,
          }),
        },
      );
      setPreview(data);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Preview failed');
    }
  };

  const handleCheckout = async (planCode = selectedPlan) => {
    if (!activeWorkspaceId) return;
    try {
      const data = await call<CheckoutResponse>(
        `/api/v1/workspaces/${activeWorkspaceId}/billing/checkout`,
        {
          method: 'POST',
          body: JSON.stringify({
            plan_code: planCode,
            provider: 'local_sim',
            promo_code: promoCode.trim() || undefined,
            referral_code: referralInput.trim() || undefined,
            currency,
            country_code: countryCode,
          }),
        },
      );
      setEntitlement(data.entitlement);
      setPreview(data.pricing);
      setStatusMessage(`Upgraded workspace to ${data.entitlement.plan_name} (${data.entitlement.status}).`);
      await loadBillingState();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Checkout failed');
    }
  };

  const handlePortal = async () => {
    if (!activeWorkspaceId) return;
    try {
      const data = await call<BillingPortalResponse>(`/api/v1/workspaces/${activeWorkspaceId}/billing/portal`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setPortalUrls(data);
      setStatusMessage(`Manage URL ready (${data.provider}): ${data.portal_url}`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create portal link');
    }
  };

  const handleRestorePurchases = async () => {
    if (!activeWorkspaceId) return;
    try {
      const data = await call<RestorePurchasesResponse>(`/api/v1/workspaces/${activeWorkspaceId}/billing/restore`, {
        method: 'POST',
        body: JSON.stringify({ provider: 'apple_iap', receipt_token: 'local-sim-pro-receipt-v1' }),
      });
      setEntitlement(data.entitlement);
      setStatusMessage(`Restored purchases: ${data.entitlement.plan_name} (${data.entitlement.status}).`);
      await loadBillingState();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Restore failed');
    }
  };

  const handleAttributeReferral = async () => {
    if (!referralInput.trim()) return;
    try {
      const summary = await call<ReferralSummaryResponse>('/api/v1/referrals/attribute', {
        method: 'POST',
        body: JSON.stringify({ referral_code: referralInput.trim(), campaign: 'web-panel' }),
      });
      setReferral(summary);
      setStatusMessage(`Referral attributed to ${summary.attributed_by ?? referralInput.trim()}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Referral failed');
    }
  };

  const handleRunSim = async (scenario: DevBillingScenario, meterKey?: 'items' | 'seats', usedValue?: number) => {
    if (!activeWorkspaceId) return;
    try {
      const res = await call<{ scenario: string; entitlement?: WorkspaceEntitlementResponse }>(
        '/api/v1/dev/simulators/billing-event',
        {
          method: 'POST',
          body: JSON.stringify({
            tenant_id: activeWorkspaceId,
            scenario,
            meter_key: meterKey,
            used_value: usedValue,
          }),
        },
      );
      if (res.entitlement) {
        setEntitlement(res.entitlement);
      }
      setStatusMessage(`Simulator executed: ${scenario}`);
      await loadBillingState();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Simulator failed');
    }
  };

  return (
    <Card title={t('billing.heading')}>
      <div style={{ display: 'grid', gap: '12px' }}>
        {errorMessage ? (
          <p role="alert" style={{ margin: 0, fontSize: '12px', color: 'var(--ffapp-status-danger, #b91c1c)' }}>
            {errorMessage}
          </p>
        ) : null}
        {statusMessage ? (
          <p role="status" style={{ margin: 0, fontSize: '12px', color: 'var(--ffapp-status-success, #047857)' }}>
            {statusMessage}
          </p>
        ) : null}

        {entitlement && entitlement.recovery_banner !== 'none' ? (
          <div
            role="alert"
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid var(--ffapp-status-danger, #b91c1c)',
              backgroundColor: 'rgba(185, 28, 28, 0.08)',
              fontSize: '13px',
            }}
          >
            <strong>Recovery Notice ({entitlement.status}):</strong>{' '}
            {entitlement.recovery_banner === 'grace_period'
              ? t('billing.graceBanner')
              : entitlement.recovery_banner === 'on_hold'
                ? t('billing.holdBanner')
                : t('billing.revokedBanner')}
          </div>
        ) : null}

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ fontSize: '12px' }}>
            Currency{' '}
            <select aria-label="Billing currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="ILS">ILS</option>
            </select>
          </label>
          <label style={{ fontSize: '12px' }}>
            Tax Region{' '}
            <select aria-label="Tax country" value={countryCode} onChange={(e) => setCountryCode(e.target.value)}>
              <option value="US">US (0% VAT)</option>
              <option value="DE">DE (19% VAT)</option>
              <option value="GB">GB (20% VAT)</option>
              <option value="IL">IL (18% VAT)</option>
            </select>
          </label>
          <a href="/billing" style={{ fontSize: '12px', color: 'var(--ffapp-accent-primary, #4338ca)' }}>
            Pricing &amp; Refund Policy
          </a>
        </div>

        {catalog ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
            {catalog.plans.map((plan) => {
              const isCurrent = entitlement?.plan_code === plan.code;
              return (
                <div
                  key={plan.code}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: isCurrent
                      ? '2px solid var(--ffapp-accent-primary, #4338ca)'
                      : '1px solid var(--ffapp-border-subtle, #cbd5e1)',
                    display: 'grid',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{plan.name}</strong>
                    <span style={{ fontSize: '13px', fontWeight: 700 }}>
                      {plan.localized_price}/{plan.interval}
                    </span>
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--ffapp-text-muted, #475569)' }}>
                    Seats: {plan.quotas.max_seats} · Items: {plan.quotas.max_items} · AI tokens/mo:{' '}
                    {plan.quotas.max_ai_tokens_monthly}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--ffapp-text-muted, #475569)' }}>
                    {plan.cancellation_terms}
                  </div>
                  {user && activeWorkspaceId ? (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <Button variant="secondary" onClick={() => void handlePreview(plan.code)}>
                        {t('billing.applyPromo')}
                      </Button>
                      {plan.code !== 'free' && !isCurrent ? (
                        <Button onClick={() => void handleCheckout(plan.code)}>
                          {t('billing.upgradeToPro')}
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

        {user && activeWorkspaceId ? (
          <>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="text"
                placeholder={t('billing.promoPlaceholder')}
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                style={{ padding: '6px 8px', fontSize: '12px' }}
              />
              <Button variant="secondary" onClick={() => void handlePreview(selectedPlan)}>
                {t('billing.applyPromo')}
              </Button>
              <Button variant="secondary" onClick={() => void handlePortal()}>
                {t('billing.manageSubscription')}
              </Button>
              <Button variant="secondary" onClick={() => void handleRestorePurchases()}>
                {t('billing.restorePurchases')}
              </Button>
            </div>

            {preview ? (
              <div
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(67, 56, 202, 0.06)',
                  fontSize: '12px',
                  display: 'grid',
                  gap: '4px',
                }}
              >
                <div>
                  <strong>Checkout Summary ({preview.plan_code}):</strong> Subtotal {preview.subtotal_cents / 100}{' '}
                  {preview.currency} · Discount -{preview.discount_cents / 100} · VAT ({preview.vat_rate_pct}%){' '}
                  {preview.vat_cents / 100} · <strong>Total {preview.total_cents / 100} {preview.currency}</strong>/
                  {preview.interval}
                </div>
                <div>
                  {preview.auto_renewal_notice} ({preview.cancellation_terms}){' '}
                  <a href={preview.refund_policy_url}>Refund Policy</a>
                </div>
              </div>
            ) : null}

            {portalUrls ? (
              <div style={{ fontSize: '12px', color: 'var(--ffapp-text-muted, #475569)' }}>
                Portal links: Web <code>{portalUrls.portal_url}</code> · iOS{' '}
                <code>{portalUrls.ios_manage_url}</code> · Android <code>{portalUrls.android_manage_url}</code>
              </div>
            ) : null}

            {entitlement ? (
              <div style={{ display: 'grid', gap: '8px' }}>
                <div style={{ fontSize: '13px', fontWeight: 600 }}>
                  {t('billing.quotasHeading')} — {entitlement.plan_name} ({entitlement.status})
                </div>
                {entitlement.meters.map((m) => (
                  <div key={m.meter_key} style={{ display: 'grid', gap: '2px', fontSize: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>{m.meter_key}</span>
                      <span>
                        {m.used_value} / {m.limit_value} ({m.percent_used}%)
                      </span>
                    </div>
                    <div style={{ height: '6px', borderRadius: '4px', backgroundColor: '#e2e8f0', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.min(100, m.percent_used)}%`,
                          height: '100%',
                          backgroundColor: m.exceeded_100
                            ? '#dc2626'
                            : m.warning_80
                              ? '#d97706'
                              : '#4338ca',
                        }}
                      />
                    </div>
                    {m.exceeded_100 ? (
                      <span style={{ color: '#b91c1c' }}>{t('billing.exceeded100')}</span>
                    ) : m.warning_80 ? (
                      <span style={{ color: '#b45309' }}>{t('billing.warning80')}</span>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}

            {referral ? (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', fontSize: '12px' }}>
                <span>
                  Your Referral Code: <strong>{referral.my_referral_code}</strong> (Referrals:{' '}
                  {referral.referrals_count})
                </span>
                <input
                  type="text"
                  placeholder="Enter friend referral code"
                  value={referralInput}
                  onChange={(e) => setReferralInput(e.target.value)}
                  style={{ padding: '4px 8px', fontSize: '12px' }}
                />
                <Button variant="secondary" onClick={() => void handleAttributeReferral()}>
                  Attribute Referral
                </Button>
              </div>
            ) : null}

            {adConfig ? (
              adConfig.ads_enabled ? (
                <div
                  style={{
                    width: `${adConfig.width}px`,
                    height: `${adConfig.height}px`,
                    border: '1px dashed var(--ffapp-border-subtle, #94a3b8)',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    display: 'grid',
                    alignContent: 'center',
                    fontSize: '11px',
                  }}
                >
                  <strong>{t('billing.adSlotLabel')}</strong>
                  <span>
                    Unit: <code>{adConfig.unit_id}</code> · Mode:{' '}
                    {adConfig.personalized ? 'Personalized (CMP consented)' : 'Non-personalized fallback'}
                  </span>
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--ffapp-status-success, #047857)' }}>
                  {t('billing.adFreeActive')}
                </p>
              )
            ) : null}

            <details style={{ fontSize: '12px' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                Local Billing &amp; Quota Simulator (Dev/Test $0)
              </summary>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                <Button variant="secondary" onClick={() => void handleRunSim('activate_pro')}>
                  Sim: Activate Pro
                </Button>
                <Button variant="secondary" onClick={() => void handleRunSim('start_trial_expiring')}>
                  Sim: 48h Trial Expiring
                </Button>
                <Button variant="secondary" onClick={() => void handleRunSim('run_trial_reminders')}>
                  Sim: Run Trial Reminders
                </Button>
                <Button variant="secondary" onClick={() => void handleRunSim('renewal_failed_grace')}>
                  Sim: Renewal Failed (Grace)
                </Button>
                <Button variant="secondary" onClick={() => void handleRunSim('grace_to_hold')}>
                  Sim: Grace -&gt; On Hold
                </Button>
                <Button variant="secondary" onClick={() => void handleRunSim('payment_recovered')}>
                  Sim: Payment Recovered
                </Button>
                <Button variant="secondary" onClick={() => void handleRunSim('refund_revoke')}>
                  Sim: Refund Revoke
                </Button>
                <Button variant="secondary" onClick={() => void handleRunSim('set_meter_usage', 'items', 40)}>
                  Sim: 80% Items Quota
                </Button>
                <Button variant="secondary" onClick={() => void handleRunSim('reset_free')}>
                  Sim: Reset Free
                </Button>
              </div>
            </details>
          </>
        ) : (
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--ffapp-text-muted, #475569)' }}>
            Sign in above to manage workspace subscriptions, usage quotas, promo codes, referrals, and local webhook
            simulations.
          </p>
        )}
      </div>
    </Card>
  );
}
