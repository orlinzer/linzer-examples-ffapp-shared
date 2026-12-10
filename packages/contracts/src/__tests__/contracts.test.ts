import { describe, expect, it } from 'vitest';
import {
  AcceptLegalRequestSchema,
  AdSlotConfigResponseSchema,
  AdSsvCallbackRequestSchema,
  AiApprovalDecisionRequestSchema,
  AiChatRequestSchema,
  AiCitationSchema,
  AiFeedbackRequestSchema,
  AiMessageDtoSchema,
  AiProvenanceSchema,
  AiSettingsResponseSchema,
  AiThreadDtoSchema,
  AiToolApprovalDtoSchema,
  AnalyticsSummaryResponseSchema,
  AuthTokenResponseSchema,
  BillingCatalogResponseSchema,
  CheckoutRequestSchema,
  ConsentStateSchema,
  CreateApiKeyRequestSchema,
  CreateImportRequestSchema,
  CreateItemRequestSchema,
  CreateReportRequestSchema,
  CreateRtcRoomRequestSchema,
  CreateSessionReplayRequestSchema,
  CreateSupportTicketRequestSchema,
  CreateWebhookRequestSchema,
  CreateWorkspaceRequestSchema,
  DeferredAttributionClaimRequestSchema,
  DesktopUpdateManifestSchema,
  GeoLocationTagRequestSchema,
  CalendarIcsRequestSchema,
  VoiceTranscribeRequestSchema,
  DevBillingSimRequestSchema,
  DlqJobDtoSchema,
  FeatureFlagDtoSchema,
  GdprExportJobSchema,
  ItemDtoSchema,
  LoginRequestSchema,
  MediaPresignRequestSchema,
  MinClientVersionsSchema,
  NotificationListResponseSchema,
  ProblemDetailsSchema,
  PublicStatusResponseSchema,
  RbacCheckResponseSchema,
  RegisterRequestSchema,
  RetentionRunResponseSchema,
  RtcJoinTokenResponseSchema,
  RtcQosSampleRequestSchema,
  RtcRecordingConsentRequestSchema,
  RtcRoomDtoSchema,
  RtcSignalPayloadSchema,
  SystemMetaResponseSchema,
  TrackAnalyticsEventRequestSchema,
  UpdateConsentRequestSchema,
  WorkspaceEntitlementResponseSchema,
  WsEventEnvelopeSchema,
  createProblemDetails,
} from '../index';

describe('@ffapp/contracts', () => {
  it('validates RFC 9457 problem details envelopes', () => {
    const pd = createProblemDetails({
      type: 'https://linzerhub.local/errors/validation-failed',
      title: 'Validation Failed',
      status: 422,
      detail: 'Email is invalid.',
      error_code: 'VALIDATION_ERROR',
      trace_id: 'trace-1234',
      field_errors: [{ field: 'email', message: 'Invalid format' }],
    });
    expect(ProblemDetailsSchema.parse(pd)).toEqual(pd);
  });

  it('rejects non-true essential consent', () => {
    expect(() =>
      ConsentStateSchema.parse({
        essential: false,
        analytics: false,
        replay: false,
        advertising: false,
      }),
    ).toThrow();
  });

  it('validates system meta payload structure', () => {
    const meta = SystemMetaResponseSchema.parse({
      product: 'Linzer Hub',
      service: 'linzer-examples-ffapp-bl',
      version: '0.1.0',
      stage: 'stage-1',
      environment: 'test',
      architecture: {
        gateway: 'linzer-examples-ffapp-gw',
        business_logic: 'linzer-examples-ffapp-bl',
        shared: 'linzer-examples-ffapp-shared',
        edge_proxy: 'nginx',
      },
      seeded_personas: 6,
      seeded_workspaces: 2,
      timestamp: new Date().toISOString(),
    });
    expect(meta.seeded_personas).toBe(6);
  });

  it('validates Stage 2 auth, RBAC, and GDPR export schemas', () => {
    const reg = RegisterRequestSchema.parse({
      email: 'alice@linzerhub.local',
      password: 'Password123!',
      display_name: 'Alice',
      redirect_to: '/w/linzer-public-showcase',
    });
    expect(reg.email).toBe('alice@linzerhub.local');

    expect(() => LoginRequestSchema.parse({ email: 'not-email', password: 'pw' })).toThrow();

    const tokenRes = AuthTokenResponseSchema.parse({
      access_token: 'header.payload.sig',
      expires_in: 900,
      user: {
        id: '00000000-0000-7000-8000-000000000001',
        email: 'free@linzerhub.local',
        email_verified: true,
        phone_e164: null,
        display_name: 'Free Owner Persona',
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
    expect(tokenRes.expires_in).toBe(900);

    const exportJob = GdprExportJobSchema.parse({
      id: '00000000-0000-7000-8000-000000000999',
      status: 'completed',
      progress_pct: 100,
      object_key: 'exports/u1/export.json',
      json_payload: { email: 'free@linzerhub.local' },
      csv_payload: 'section,key,value',
      created_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    });
    expect(exportJob.progress_pct).toBe(100);

    expect(RbacCheckResponseSchema.parse({ allowed: false, role: 'viewer', action: 'workspace:manage' }).allowed).toBe(
      false,
    );
  });

  it('validates Stage 3 workspace, item, media, import, and WS event contracts', () => {
    const wsReq = CreateWorkspaceRequestSchema.parse({
      name: 'Engineering Core',
      description: 'Shared workspace',
      is_public_hub: true,
    });
    expect(wsReq.is_public_hub).toBe(true);

    const itemReq = CreateItemRequestSchema.parse({
      kind: 'doc',
      title: 'Runbook v1',
      body_markdown: '# Hello @pro',
      visibility: 'public',
      tags: ['ops'],
    });
    expect(itemReq.tags).toEqual(['ops']);

    const item = ItemDtoSchema.parse({
      id: '00000000-0000-7000-8000-000000000401',
      tenant_id: '00000000-0000-7000-8000-000000000201',
      author_id: '00000000-0000-7000-8000-000000000003',
      kind: 'doc',
      title: 'Runbook v1',
      body_markdown: '# Hello @pro',
      body_html_sanitized: '<h1>Hello @pro</h1>',
      visibility: 'public',
      status: 'open',
      tags: ['ops'],
      version: 1,
      etag: '"v1"',
      deleted_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    expect(item.etag).toBe('"v1"');

    const media = MediaPresignRequestSchema.parse({
      filename: 'photo.jpg',
      mime_type: 'image/jpeg',
      size_bytes: 2048,
    });
    expect(media.size_bytes).toBe(2048);

    const imp = CreateImportRequestSchema.parse({
      format: 'csv',
      payload: 'kind,title,body_markdown\ntask,First,Hello',
    });
    expect(imp.format).toBe('csv');

    const ev = WsEventEnvelopeSchema.parse({
      event_id: '00000000-0000-7000-8000-000000000801',
      type: 'media.ready',
      tenant_id: '00000000-0000-7000-8000-000000000201',
      timestamp: new Date().toISOString(),
      payload: { asset_id: 'a1' },
    });
    expect(ev.type).toBe('media.ready');
  });

  it('validates Stage 4 consent, legal, notifications, webhooks, moderation, support, and DLQ contracts', () => {
    const updConsent = UpdateConsentRequestSchema.parse({
      anon_subject_id: 'anon-1234',
      analytics: false,
      replay: false,
      advertising: false,
    });
    expect(updConsent.analytics).toBe(false);

    expect(AcceptLegalRequestSchema.parse({ doc_types: ['terms', 'privacy'] }).doc_types).toHaveLength(2);
    expect(CreateApiKeyRequestSchema.parse({ name: 'CI Key', scopes: ['workspace:read'] }).scopes).toEqual([
      'workspace:read',
    ]);
    expect(CreateWebhookRequestSchema.parse({ url: 'https://hooks.example.org/events', events: ['item.created'] }).events)
      .toHaveLength(1);
    expect(
      CreateReportRequestSchema.parse({ target_type: 'item', target_id: 'item-1', reason: 'Spam content' }).target_type,
    ).toBe('item');
    expect(
      CreateSupportTicketRequestSchema.parse({
        subject: 'Cannot export PDF',
        body: 'Export failed with timeout in workspace showcase.',
      }).subject,
    ).toBe('Cannot export PDF');

    const inbox = NotificationListResponseSchema.parse({
      unread_count: 1,
      items: [
        {
          id: '00000000-0000-7000-8000-000000000701',
          category: 'security',
          title: 'Welcome',
          body: 'Notification inbox ready',
          deep_link: '/',
          read_at: null,
          created_at: new Date().toISOString(),
        },
      ],
    });
    expect(inbox.unread_count).toBe(1);

    const status = PublicStatusResponseSchema.parse({
      overall: 'ok',
      maintenance_mode: false,
      version: '0.4.0',
      timestamp: new Date().toISOString(),
      incidents: [],
    });
    expect(status.overall).toBe('ok');

    const dlq = DlqJobDtoSchema.parse({
      id: '00000000-0000-7000-8000-000000000702',
      queue_name: 'webhooks',
      job_type: 'webhook.deliver',
      payload: { webhook_id: 'wh1' },
      error_message: 'HTTP 502 Bad Gateway',
      attempts: 3,
      status: 'failed',
      created_at: new Date().toISOString(),
      replayed_at: null,
    });
    expect(dlq.attempts).toBe(3);
  });

  it('validates Stage 5 billing catalog, checkout, entitlement, quota, simulator, and ad SSV contracts', () => {
    const catalog = BillingCatalogResponseSchema.parse({
      currency: 'EUR',
      country_code: 'DE',
      vat_rate_pct: 19,
      plans: [
        {
          id: '00000000-0000-7000-8000-000000000102',
          code: 'pro_monthly',
          name: 'Pro Monthly',
          price_cents: 1380,
          currency: 'EUR',
          localized_price: '€13.80',
          interval: 'month',
          trial_days: 14,
          intro_offer_eligible: true,
          quotas: { max_seats: 25, max_items: 5000, max_storage_bytes: 5368709120, max_ai_tokens_monthly: 250000 },
          cancellation_terms: 'Cancel any time before renewal.',
          refund_policy_url: '/terms#refunds',
        },
      ],
    });
    expect(catalog.vat_rate_pct).toBe(19);

    const checkout = CheckoutRequestSchema.parse({
      plan_code: 'pro_monthly',
      provider: 'local_sim',
      promo_code: 'LAUNCH20',
      currency: 'USD',
      country_code: 'US',
    });
    expect(checkout.promo_code).toBe('LAUNCH20');

    const entitlement = WorkspaceEntitlementResponseSchema.parse({
      tenant_id: '00000000-0000-7000-8000-000000000202',
      plan_code: 'free',
      plan_name: 'Free',
      provider: 'local_sim',
      status: 'grace_period',
      ad_free: false,
      current_period_end: null,
      grace_until: new Date().toISOString(),
      trial_reminder_sent_at: null,
      recovery_banner: 'grace_period',
      quotas: { max_seats: 3, max_items: 50, max_storage_bytes: 52428800, max_ai_tokens_monthly: 5000 },
      meters: [
        {
          meter_key: 'items',
          used_value: 40,
          limit_value: 50,
          percent_used: 80,
          warning_80: true,
          exceeded_100: false,
          warn_80_sent_at: new Date().toISOString(),
        },
      ],
    });
    expect(entitlement.meters[0]?.warning_80).toBe(true);

    const adConfig = AdSlotConfigResponseSchema.parse({
      ads_enabled: true,
      ad_free: false,
      personalized: false,
      child_directed: false,
      unit_id: 'linzer-test-ad-unit-banner',
      width: 320,
      height: 100,
      reason: 'non_personalized_fallback',
    });
    expect(adConfig.width).toBe(320);

    expect(
      AdSsvCallbackRequestSchema.parse({
        transaction_id: 'tx-ssv-001',
        user_id: '00000000-0000-7000-8000-000000000001',
        reward_type: 'bonus_quota_credit',
        reward_amount: 10,
        timestamp: 1765300000,
        signature: '0123456789abcdef0123456789abcdef',
      }).transaction_id,
    ).toBe('tx-ssv-001');

    expect(
      DevBillingSimRequestSchema.parse({
        tenant_id: '00000000-0000-7000-8000-000000000202',
        scenario: 'set_meter_usage',
        meter_key: 'items',
        used_value: 40,
      }).scenario,
    ).toBe('set_meter_usage');
  });

  it('validates Stage 6 feature flags, min client versions, analytics, replays, and retention schemas', () => {
    expect(
      FeatureFlagDtoSchema.parse({
        key: 'observability_enabled',
        enabled: true,
        rollout_pct: 100,
        updated_at: new Date().toISOString(),
      }).rollout_pct,
    ).toBe(100);
    expect(
      MinClientVersionsSchema.parse({ web: '0.1.0', desktop: '0.1.0', ios: '0.1.0', android: '0.1.0' }).web,
    ).toBe('0.1.0');
    expect(
      TrackAnalyticsEventRequestSchema.parse({
        event_name: 'page_view',
        funnel_step: 'activation',
        dwell_ms: 1200,
        consent_analytics: true,
        properties: { route: '/' },
      }).event_name,
    ).toBe('page_view');
    expect(
      AnalyticsSummaryResponseSchema.parse({
        total_events: 1,
        avg_dwell_ms: 1200,
        by_event: { page_view: 1 },
        by_funnel_step: { activation: 1 },
      }).total_events,
    ).toBe(1);
    expect(
      CreateSessionReplayRequestSchema.parse({
        route: '/',
        duration_ms: 3500,
        consent_replay: true,
        events: [{ type: 'input', timestamp: 120, selector: '#email', value: 'user@example.com' }],
      }).events,
    ).toHaveLength(1);
    expect(
      RetentionRunResponseSchema.parse({
        expired_tokens_deleted: 2,
        aged_trash_deleted: 1,
        aged_analytics_deleted: 0,
        audit_partitions_checked: 1,
        audit_partitions_dropped: 0,
        ran_at: new Date().toISOString(),
      }).audit_partitions_checked,
    ).toBe(1);
  });

  it('validates Stage 7A AI provenance, citations, chat, HITL approval, feedback, and settings schemas', () => {
    const prov = AiProvenanceSchema.parse({
      ai_generated: true,
      eu_ai_act_art50_notice: 'Generated by Linzer Hub local AI assistant.',
      provider_mode: 'local_ollama',
      model: 'qwen2.5:1.5b',
      zero_retention: true,
      no_training: true,
      generated_at: new Date().toISOString(),
    });
    expect(prov.no_training).toBe(true);
    expect(
      AiCitationSchema.parse({
        index: 1,
        item_id: '00000000-0000-7000-8000-000000000401',
        title: 'Runbook v1',
        excerpt: 'Checklist for zero-downtime release',
        score: 0.82,
      }).index,
    ).toBe(1);
    expect(
      AiChatRequestSchema.parse({ message: 'Summarize workspace runbooks' }).acknowledge_disclosure,
    ).toBe(true);
    expect(AiApprovalDecisionRequestSchema.parse({ decision: 'approve' }).decision).toBe('approve');
    expect(AiFeedbackRequestSchema.parse({ rating: 1 }).rating).toBe(1);
    expect(
      AiThreadDtoSchema.parse({
        id: '00000000-0000-7000-8000-000000000501',
        tenant_id: '00000000-0000-7000-8000-000000000201',
        title: 'Release Check',
        summary_text: null,
        message_count: 2,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }).message_count,
    ).toBe(2);
    expect(
      AiMessageDtoSchema.parse({
        id: '00000000-0000-7000-8000-000000000502',
        thread_id: '00000000-0000-7000-8000-000000000501',
        role: 'assistant',
        content: 'Verified [1]',
        citations: [],
        provenance: prov,
        rating: 1,
        tokens_in: 10,
        tokens_out: 25,
        created_at: new Date().toISOString(),
      }).role,
    ).toBe('assistant');
    expect(
      AiToolApprovalDtoSchema.parse({
        id: '00000000-0000-7000-8000-000000000503',
        thread_id: '00000000-0000-7000-8000-000000000501',
        tool_name: 'create_workspace_item',
        arguments: { title: 'Follow-up task' },
        status: 'pending',
        created_at: new Date().toISOString(),
        decided_at: null,
      }).status,
    ).toBe('pending');
    expect(
      AiSettingsResponseSchema.parse({
        provider_mode: 'local_sandbox',
        model: 'qwen2.5:1.5b',
        embedding_model: 'nomic-embed-text',
        zero_retention: true,
        no_training: true,
        subprocessors: ['Local Ollama (--profile ai) / Deterministic Sandbox'],
        eu_ai_act_art50_notice: 'AI Disclosure',
        min_confidence_default: 0.35,
        ai_tokens_quota: null,
      }).zero_retention,
    ).toBe(true);
  });

  it('validates Stage 7B WebRTC room, TURN join token, QoS, consent, and signal contracts', () => {
    const room = RtcRoomDtoSchema.parse({
      id: '00000000-0000-7000-8000-000000000951',
      tenant_id: '00000000-0000-7000-8000-000000000201',
      host_user_id: '00000000-0000-7000-8000-000000000003',
      title: 'Architecture Review Call',
      livekit_room_name: 'tenant-201-room-951',
      recording_active: false,
      transcription_active: false,
      participant_count: 1,
      started_at: new Date().toISOString(),
      ended_at: null,
    });
    expect(room.title).toBe('Architecture Review Call');

    const join = RtcJoinTokenResponseSchema.parse({
      room,
      livekit_url: 'ws://127.0.0.1:7880',
      livekit_token: 'header.payload.sig',
      ice_servers: [{ urls: ['stun:127.0.0.1:3478'], username: '1700000000:u1', credential: 'hmac' }],
      turn_expires_at: new Date().toISOString(),
      recording_banner_required: false,
      recording_notice: null,
      simulcast_layers: ['high', 'medium', 'low', 'audio_only'],
      consents: [],
    });
    expect(join.simulcast_layers).toContain('audio_only');

    expect(RtcRecordingConsentRequestSchema.parse({ consent_type: 'recording', granted: true }).granted).toBe(true);
    expect(
      RtcQosSampleRequestSchema.parse({
        rtt_ms: 42,
        jitter_ms: 4.5,
        packet_loss_pct: 0.2,
        bitrate_kbps: 1400,
        active_layer: 'high',
        ice_restart_count: 0,
        audio_only: false,
      }).active_layer,
    ).toBe('high');
    expect(
      RtcSignalPayloadSchema.parse({
        room_id: room.id,
        signal_type: 'ice_restart',
        data: { attempt: 1 },
      }).signal_type,
    ).toBe('ice_restart');
  });

  it('validates Stage 8 geo, calendar, voice, deferred attribution, and desktop update contracts', () => {
    expect(GeoLocationTagRequestSchema.parse({ lat: 37.7749, lng: -122.4194, label: 'SF HQ' }).label).toBe('SF HQ');
    expect(
      CalendarIcsRequestSchema.parse({
        title: 'Standup',
        start_iso: '2026-12-15T09:00:00.000Z',
        duration_minutes: 30,
        rrule: 'FREQ=WEEKLY;COUNT=2',
      }).count,
    ).toBe(3);
    expect(VoiceTranscribeRequestSchema.parse({ hint_text: 'Check RLS' }).language).toBe('en');
    expect(
      DeferredAttributionClaimRequestSchema.parse({ token: 'attr-tok-1234', platform: 'ios' }).platform,
    ).toBe('ios');
    expect(
      DesktopUpdateManifestSchema.parse({
        version: '1.2.0',
        release_date: '2026-12-10T22:00:00.000Z',
        sha256: 'a'.repeat(64),
        signature_ed25519: 'sig-base64url-placeholder-1234',
        download_url: 'https://releases.linzerhub.local/desktop-1.2.0.AppImage',
        notes: 'Stage 8 signed update release',
      }).version,
    ).toBe('1.2.0');
  });
});
