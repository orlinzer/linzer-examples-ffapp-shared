import { describe, expect, it, vi } from 'vitest';
import {
  EU_AI_ACT_ART50_NOTICE,
  HAPTIC_PATTERNS,
  buildQrSvgPayload,
  computeAdaptiveSimulcastLayer,
  computeIceRestartBackoffMs,
  createAuthSessionStore,
  createConsentStore,
  createEntitlementStore,
  createFfappI18n,
  createNavigationStateRestorer,
  createWorkspaceCacheStore,
  enMessages,
  evaluateMobileTrackingPermission,
  evaluateRecordingBanner,
  evaluateRolloutFlag,
  evaluateStoreReviewEligibility,
  expandRruleOccurrences,
  formatCitationLabel,
  formatCurrency,
  formatDistance,
  generateRfc5545Ics,
  getDirection,
  getPermissionRationale,
  getRecoveryBannerState,
  hasAnalyticsConsent,
  heMessages,
  isSemverAtLeast,
  parseQrCodePayload,
  parseSafeDeepLink,
  parseSseChunk,
  resolveAdaptiveMediaPlayback,
  resolveAudioOnlyFallback,
  scrubPiiObject,
  scrubPiiString,
  shouldRenderAds,
  triggerSafeHaptic,
  validateSafeRedirect,
} from '../index';

describe('@ffapp/core', () => {
  it('defaults non-essential consent switches to false (NFR-PRV-001)', () => {
    const store = createConsentStore();
    const state = store.getState();
    expect(state.essential).toBe(true);
    expect(state.analytics).toBe(false);
    expect(state.replay).toBe(false);
    expect(state.advertising).toBe(false);

    state.acceptAll();
    expect(store.getState().analytics).toBe(true);
    expect(store.getState().decided).toBe(true);
    expect(hasAnalyticsConsent(store.getState())).toBe(true);
    state.rejectNonEssential();
    expect(store.getState().analytics).toBe(false);
    expect(store.getState().essential).toBe(true);
    expect(hasAnalyticsConsent(store.getState())).toBe(false);
  });

  it('maintains 100% key parity between en (LTR) and he (RTL) bundles', () => {
    expect(Object.keys(enMessages)).toEqual(Object.keys(heMessages));
    expect(Object.keys(enMessages.common)).toEqual(Object.keys(heMessages.common));
    expect(Object.keys(enMessages.status)).toEqual(Object.keys(heMessages.status));
    expect(Object.keys(enMessages.auth)).toEqual(Object.keys(heMessages.auth));
    expect(Object.keys(enMessages.workspace)).toEqual(Object.keys(heMessages.workspace));
    expect(Object.keys(enMessages.editor)).toEqual(Object.keys(heMessages.editor));
    expect(Object.keys(enMessages.trash)).toEqual(Object.keys(heMessages.trash));
    expect(Object.keys(enMessages.media)).toEqual(Object.keys(heMessages.media));
    expect(Object.keys(enMessages.admin)).toEqual(Object.keys(heMessages.admin));
    expect(Object.keys(enMessages.palette)).toEqual(Object.keys(heMessages.palette));
    expect(Object.keys(enMessages.onboarding)).toEqual(Object.keys(heMessages.onboarding));
    expect(Object.keys(enMessages.changelog)).toEqual(Object.keys(heMessages.changelog));
    expect(Object.keys(enMessages.regional)).toEqual(Object.keys(heMessages.regional));
    expect(Object.keys(enMessages.compliance)).toEqual(Object.keys(heMessages.compliance));
    expect(Object.keys(enMessages.notifications)).toEqual(Object.keys(heMessages.notifications));
    expect(Object.keys(enMessages.billing)).toEqual(Object.keys(heMessages.billing));
    expect(Object.keys(enMessages.ops)).toEqual(Object.keys(heMessages.ops));
    expect(getDirection('en')).toBe('ltr');
    expect(getDirection('he')).toBe('rtl');

    const i18n = createFfappI18n('he');
    expect(i18n.t('common.brand')).toBe(heMessages.common.brand);
  });

  it('validates safe internal and deep-link redirects while blocking open redirects (FR-AUTH-009)', () => {
    expect(validateSafeRedirect('/w/linzer-public-showcase?tab=items')).toBe('/w/linzer-public-showcase?tab=items');
    expect(validateSafeRedirect('linzerhub://w/linzer-public-showcase')).toBe('linzerhub://w/linzer-public-showcase');
    expect(validateSafeRedirect('https://evil.example.com')).toBe('/');
    expect(validateSafeRedirect('//evil.example.com')).toBe('/');
    expect(validateSafeRedirect('javascript:alert(1)')).toBe('/');
  });

  it('purges local secure credentials and offline caches upon session clear (NFR-SEC-002)', async () => {
    const clearAll = vi.fn().mockResolvedValue(undefined);
    const setToken = vi.fn().mockResolvedValue(undefined);
    const purgeAllUserData = vi.fn().mockResolvedValue(undefined);

    const store = createAuthSessionStore({
      secureAuth: { getToken: async () => null, setToken, clearAll },
      storage: { getItem: async () => null, setItem: async () => undefined, purgeAllUserData },
    });

    await store.setSession({
      accessToken: 'jwt-123',
      user: {
        id: '00000000-0000-7000-8000-000000000001',
        email: 'free@linzerhub.local',
        email_verified: true,
        phone_e164: null,
        display_name: 'Free Persona',
        locale: 'en',
        timezone: 'UTC',
        regional_prefs: { unit_system: 'metric', clock: '24h', week_start: 'mon', currency: 'USD' },
        notification_prefs: { security_alerts: true, transactional: true, marketing: false },
        is_guest: false,
        is_system_admin: false,
        mfa_enabled: false,
        passkey_count: 0,
        workspaces: [],
        created_at: new Date().toISOString(),
      },
    });
    expect(setToken).toHaveBeenCalledWith('jwt-123');
    expect(store.getState().user?.email).toBe('free@linzerhub.local');

    await store.clearSession(false);
    expect(clearAll).toHaveBeenCalledTimes(1);
    expect(purgeAllUserData).toHaveBeenCalledTimes(1);
    expect(store.getState().user).toBeNull();
    store.destroy();
  });

  it('formats currency and distance independently of UI locale', () => {
    expect(
      formatDistance(5000, {
        locale: 'en',
        timezone: 'UTC',
        clock: '24h',
        unit_system: 'metric',
        currency: 'USD',
      }),
    ).toBe('5 km');

    expect(
      formatDistance(1609.344, {
        locale: 'en',
        timezone: 'UTC',
        clock: '12h',
        unit_system: 'imperial',
        currency: 'USD',
      }),
    ).toBe('1 mi');

    expect(
      formatCurrency(29, {
        locale: 'en',
        timezone: 'UTC',
        clock: '24h',
        unit_system: 'metric',
        currency: 'USD',
      }),
    ).toContain('29');
  });

  it('queues offline mutations idempotently, saves drafts, and purges local state (FR-UX-005/021, NFR-SEC-002)', async () => {
    const storeMap = new Map<string, string>();
    const purgeAllUserData = vi.fn(async () => {
      storeMap.clear();
    });
    const cache = createWorkspaceCacheStore({
      getItem: async (k) => storeMap.get(k) ?? null,
      setItem: async (k, v) => {
        storeMap.set(k, v);
      },
      purgeAllUserData,
    });

    await cache.saveDraft('new:ws1', 'Offline Spec', '# Body');
    await cache.enqueueMutation({
      idempotencyKey: '00000000-0000-7000-8000-000000000901',
      method: 'POST',
      path: '/api/v1/workspaces/ws1/items',
      body: { title: 'Offline Spec' },
    });
    await cache.enqueueMutation({
      idempotencyKey: '00000000-0000-7000-8000-000000000901',
      method: 'POST',
      path: '/api/v1/workspaces/ws1/items',
      body: { title: 'Offline Spec' },
    });

    expect(cache.getState().outbox).toHaveLength(1);
    const flushed = await cache.flushOutbox(async () => true);
    expect(flushed).toEqual({ sent: 1, remaining: 0 });
    expect(cache.getState().drafts['new:ws1']?.title).toBe('Offline Spec');

    await cache.purgeAllUserData();
    expect(purgeAllUserData).toHaveBeenCalledTimes(1);
    expect(Object.keys(cache.getState().drafts)).toHaveLength(0);
  });

  it('provides localized just-in-time permission rationale and recovery copy (FR-COMP-007)', () => {
    const en = getPermissionRationale('notifications', 'en');
    const he = getPermissionRationale('camera', 'he');
    expect(en.permission).toBe('notifications');
    expect(en.denialRecovery).toContain('Settings');
    expect(he.permission).toBe('camera');
    expect(he.title.length).toBeGreaterThan(3);
  });

  it('evaluates unified entitlement store, recovery banners, and ad-policy consent gating (ARC-007, FR-BILL-011/012)', () => {
    const store = createEntitlementStore({
      tenant_id: '00000000-0000-7000-8000-000000000202',
      plan_code: 'free',
      plan_name: 'Free',
      provider: 'local_sim',
      status: 'free',
      ad_free: false,
      current_period_end: null,
      grace_until: null,
      trial_reminder_sent_at: null,
      recovery_banner: 'none',
      quotas: { max_seats: 3, max_items: 50, max_storage_bytes: 52428800, max_ai_tokens_monthly: 5000 },
      meters: [],
    });

    expect(shouldRenderAds(store.getState().entitlement, { advertising: false }, false)).toEqual({
      shouldRender: true,
      personalized: false,
      childDirected: false,
      reason: 'non_personalized_fallback',
    });
    expect(shouldRenderAds(store.getState().entitlement, { advertising: true }, true)).toEqual({
      shouldRender: true,
      personalized: false,
      childDirected: true,
      reason: 'underage_child_directed',
    });

    store.getState().setEntitlement({
      ...store.getState().entitlement!,
      plan_code: 'pro_monthly',
      plan_name: 'Pro Monthly',
      status: 'active',
      ad_free: true,
    });
    expect(shouldRenderAds(store.getState().entitlement, { advertising: true }, false).shouldRender).toBe(false);
    expect(getRecoveryBannerState('grace_period')).toBe('grace_period');
    expect(getRecoveryBannerState('on_hold')).toBe('on_hold');
    expect(getRecoveryBannerState('revoked')).toBe('revoked');
  });

  it('scrubs PII/secrets, evaluates rollout buckets, and compares semver minimum versions (FR-SUP-006, NFR-PRV-003)', () => {
    expect(scrubPiiString('contact alice@linzerhub.local phone +14155552671')).toBe(
      'contact [REDACTED_EMAIL] phone [REDACTED_PHONE]',
    );
    const scrubbed = scrubPiiObject({
      email: 'alice@example.com',
      password: 'Password123!',
      note: 'token lzh_live_abcdef123456',
    });
    expect(scrubbed).toEqual({
      email: '[REDACTED]',
      password: '[REDACTED]',
      note: 'token [REDACTED_API_KEY]',
    });

    expect(evaluateRolloutFlag('flag_x', true, 100, 'user-1')).toBe(true);
    expect(evaluateRolloutFlag('flag_x', true, 0, 'user-1')).toBe(false);
    expect(isSemverAtLeast('1.0.0', '0.5.0')).toBe(true);
    expect(isSemverAtLeast('0.4.9', '0.5.0')).toBe(false);
  });

  it('parses AI SSE chunks, formats citations, and carries EU AI Act Art 50 notice (FR-AI-001/004/005)', () => {
    expect(EU_AI_ACT_ART50_NOTICE).toContain('EU AI Act Article 50');
    const parsed = parseSseChunk(
      'event: provenance\ndata: {"ai_generated":true}\n\nevent: token\ndata: {"text":"Hello"}\n\nevent: partial',
    );
    expect(parsed.events).toHaveLength(2);
    expect(parsed.events[0]).toEqual({ event: 'provenance', data: '{"ai_generated":true}' });
    expect(parsed.rest).toBe('event: partial');
    expect(formatCitationLabel(1, 'Runbook v1', 0.87)).toBe('[1] Runbook v1 (87%)');
  });

  it('resolves audio-only fallback, adaptive simulcast layers, ICE backoff, and recording consent banners (FR-RTC-001/003/005, NFR-PERF-004)', () => {
    const fallback = resolveAudioOnlyFallback(
      {
        audioInputId: 'default-mic',
        videoInputId: 'default-cam',
        audioOutputId: 'speaker',
        echoCancellation: true,
        noiseSuppression: true,
        audioOnly: false,
      },
      { cameraGranted: false, micGranted: true },
    );
    expect(fallback.audioOnly).toBe(true);
    expect(fallback.cameraFallbackActive).toBe(true);
    expect(fallback.canJoin).toBe(true);

    expect(
      computeAdaptiveSimulcastLayer({ rttMs: 25, jitterMs: 3, packetLossPct: 0.1, availableBitrateKbps: 1800 })
        .recommendedLayer,
    ).toBe('high');
    const severe = computeAdaptiveSimulcastLayer({
      rttMs: 800,
      jitterMs: 110,
      packetLossPct: 22,
      availableBitrateKbps: 80,
    });
    expect(severe.recommendedLayer).toBe('audio_only');
    expect(severe.shouldRestartIce).toBe(true);
    expect(computeIceRestartBackoffMs(2)).toBe(2000);

    const lateBanner = evaluateRecordingBanner({ recording_active: true, transcription_active: false }, false);
    expect(lateBanner.bannerRequired).toBe(true);
    expect(lateBanner.lateJoinerWarning).toBe(true);
    expect(lateBanner.message).toContain('Acknowledge consent');
  });

  it('implements Stage 8 ICS/RRULE, QR, deep links, review throttling, nav state restore, ATT/AD_ID, haptics, and HLS playback', () => {
    const occ = expandRruleOccurrences('2026-12-15T09:00:00.000Z', 'FREQ=DAILY;INTERVAL=1;COUNT=3', 3);
    expect(occ).toHaveLength(3);
    const cal = generateRfc5545Ics({
      title: 'Weekly Sync',
      description: 'Notes',
      start_iso: '2026-12-15T09:00:00.000Z',
      duration_minutes: 30,
      rrule: 'FREQ=WEEKLY;COUNT=2',
      count: 2,
    });
    expect(cal.ics).toContain('BEGIN:VCALENDAR');
    expect(cal.ics).toContain('RRULE:FREQ=WEEKLY;COUNT=2');

    const svg = buildQrSvgPayload('linzerhub://workspace/w1?ref=tok123');
    expect(svg).toContain('<svg');
    expect(parseQrCodePayload('otpauth://totp/LinzerHub').kind).toBe('totp');
    expect(parseSafeDeepLink('javascript:alert(1)').valid).toBe(false);
    expect(parseSafeDeepLink('linzerhub://items/123?ref=abc999')).toEqual({
      valid: true,
      path: '/items/123',
      attributionToken: 'abc999',
    });

    expect(
      evaluateStoreReviewEligibility({
        completedMilestones: 3,
        lastPromptedAtIso: null,
        promptsThisYear: 0,
      }).eligible,
    ).toBe(true);
    expect(
      evaluateStoreReviewEligibility({
        completedMilestones: 5,
        lastPromptedAtIso: new Date().toISOString(),
        promptsThisYear: 1,
      }).eligible,
    ).toBe(false);

    const backing = new Map<string, string>();
    const restorer = createNavigationStateRestorer({
      getItem: (k) => backing.get(k) ?? null,
      setItem: (k, v) => void backing.set(k, v),
      removeItem: (k) => void backing.delete(k),
    });
    restorer.save({ route: '/items/42', draftTitle: 'Saved Draft' });
    expect(restorer.restore()?.draftTitle).toBe('Saved Draft');
    restorer.clear();
    expect(restorer.restore()).toBeNull();

    expect(evaluateMobileTrackingPermission({ platform: 'ios', attStatus: 'denied' }).canTrackCrossApp).toBe(false);
    expect(evaluateMobileTrackingPermission({ platform: 'android', androidAdIdOptOut: true }).personalizedAdsAllowed).toBe(
      false,
    );
    expect(HAPTIC_PATTERNS.success.intensity).toBe('medium');
    expect(triggerSafeHaptic('success', true, () => undefined)).toBe(true);
    expect(triggerSafeHaptic('error', false, () => undefined)).toBe(false);
    expect(resolveAdaptiveMediaPlayback('https://cdn.example.com/v.m3u8').protocol).toBe('hls');
  });
});
