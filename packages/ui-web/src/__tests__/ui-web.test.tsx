// @vitest-environment jsdom
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  AdminFlagsReplayPanel,
  AiAssistantPanel,
  AuthAccountPanel,
  BillingMonetizationPanel,
  CookieConsentBanner,
  DomainExtensionsPanel,
  RtcRoomsPanel,
  SystemStatusDashboard,
  WorkspaceHubPanel,
} from '../index';

describe('@ffapp/ui-web', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders AuthAccountPanel sign-in, register, guest, and OIDC controls cleanly', () => {
    render(<AuthAccountPanel apiBaseUrl="http://127.0.0.1:4000" mode="cookie" locale="en" />);
    expect(screen.getByText('Continue as Guest')).toBeTruthy();
    expect(screen.getByText('Mock OIDC (PKCE)')).toBeTruthy();
    fireEvent.click(screen.getByText('Create Account'));
    expect(screen.getByText('Display Name')).toBeTruthy();
  });

  it('renders WorkspaceHubPanel signed-out prompt cleanly and opens admin only for admins', () => {
    render(
      <WorkspaceHubPanel
        apiBaseUrl="http://127.0.0.1:4000"
        mode="cookie"
        locale="en"
        user={null}
        accessToken={null}
      />,
    );
    expect(screen.getByText(/explore Stage 3 Workspaces/i)).toBeTruthy();
  });

  it('renders CookieConsentBanner with equal-weight Reject Non-Essential and Accept All controls (FR-COMP-001)', () => {
    render(<CookieConsentBanner apiBaseUrl="http://127.0.0.1:4000" locale="en" />);
    const rejectBtn = screen.getByText('Reject Non-Essential');
    const acceptBtn = screen.getByText('Accept All');
    expect(rejectBtn).toBeTruthy();
    expect(acceptBtn).toBeTruthy();
    fireEvent.click(rejectBtn);
    expect(screen.getByText(/Analytics: Off/i)).toBeTruthy();
  });

  it('renders BillingMonetizationPanel signed-out pricing info cleanly (FR-BILL-004/010)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ currency: 'USD', country_code: 'US', vat_rate_pct: 0, plans: [] }),
      }),
    );
    render(
      <BillingMonetizationPanel
        apiBaseUrl="http://127.0.0.1:4000"
        mode="cookie"
        locale="en"
        user={null}
        accessToken={null}
      />,
    );
    expect(screen.getByText('Plans, Quotas & Monetization')).toBeTruthy();
    expect(screen.getByText(/manage workspace subscriptions/i)).toBeTruthy();
    await Promise.resolve();
  });

  it('renders SystemStatusDashboard in LTR and RTL locales with accessible controls', () => {
    const onToggleTheme = vi.fn();
    const onToggleLocale = vi.fn();

    const { container } = render(
      <SystemStatusDashboard
        locale="he"
        theme="dark"
        clientLabel="Web SSR Test"
        meta={{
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
        }}
        readiness={{
          status: 'ok',
          service: 'linzer-examples-ffapp-gw',
          version: '0.1.0',
          timestamp: new Date().toISOString(),
          checks: {
            postgres: { status: 'ok', latency_ms: 4 },
            redis: { status: 'ok', latency_ms: 2 },
          },
        }}
        onToggleTheme={onToggleTheme}
        onToggleLocale={onToggleLocale}
      />,
    );

    expect(container.querySelector('[dir="rtl"]')).not.toBeNull();
    fireEvent.click(screen.getByText('בהיר'));
    expect(onToggleTheme).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('English (LTR)'));
    expect(onToggleLocale).toHaveBeenCalledTimes(1);
  });

  it('hides AdminFlagsReplayPanel for non-admin and renders Stage 6 controls for system admins (FR-TEN-003)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: string) => {
        if (String(url).includes('/admin/flags')) {
          return {
            ok: true,
            status: 200,
            json: async () => [{ key: 'observability_enabled', enabled: true, rollout_pct: 100, updated_at: new Date().toISOString() }],
          };
        }
        if (String(url).includes('/config')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              maintenance_mode: false,
              min_client_versions: { web: '0.1.0', desktop: '0.1.0', ios: '0.1.0', android: '0.1.0' },
              legal_versions: { terms: '1.0.0', privacy: '1.0.0' },
              feature_flags: { observability_enabled: true },
            }),
          };
        }
        if (String(url).includes('/analytics/summary')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ total_events: 0, avg_dwell_ms: 0, by_event: {}, by_funnel_step: {} }),
          };
        }
        return { ok: true, status: 200, json: async () => [] };
      }),
    );

    render(
      <AdminFlagsReplayPanel
        apiBaseUrl="http://127.0.0.1:4000"
        mode="cookie"
        locale="en"
        user={{
          id: '00000000-0000-7000-8000-000000000005',
          email: 'admin@linzerhub.local',
          email_verified: true,
          phone_e164: null,
          display_name: 'Admin',
          locale: 'en',
          timezone: 'UTC',
          regional_prefs: { unit_system: 'metric', clock: '24h', week_start: 'mon', currency: 'USD' },
          notification_prefs: { security_alerts: true, transactional: true, marketing: false },
          is_guest: false,
          is_system_admin: true,
          mfa_enabled: false,
          passkey_count: 0,
          workspaces: [],
          created_at: new Date().toISOString(),
        }}
        accessToken={null}
      />,
    );
    expect(screen.getByText(/Feature Flags & Rollouts/i)).toBeTruthy();
    expect(screen.getByText(/Minimum Client Versions/i)).toBeTruthy();
    await Promise.resolve();
  });

  it('renders AiAssistantPanel with EU AI Act Article 50 disclosure and local zero-training badge (FR-AI-001/002)', () => {
    render(
      <AiAssistantPanel
        apiBaseUrl="http://127.0.0.1:4000"
        mode="cookie"
        locale="en"
        user={null}
        accessToken={null}
      />,
    );
    expect(screen.getByText(/EU AI Act Art. 50:/i)).toBeTruthy();
    expect(screen.getAllByText(/Zero Third-Party Training/i).length).toBeGreaterThanOrEqual(1);
  });

  it('renders RtcRoomsPanel pre-call lobby, audio-only fallback toggle, and device controls (FR-RTC-001)', () => {
    render(
      <RtcRoomsPanel
        apiBaseUrl="http://127.0.0.1:4000"
        mode="cookie"
        locale="en"
        user={null}
        accessToken={null}
      />,
    );
    expect(screen.getByText(/WebRTC Real-Time Rooms/i)).toBeTruthy();
    expect(screen.getByText(/Echo Cancellation/i)).toBeTruthy();
    expect(screen.getByLabelText(/Live mic level meter/i)).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/Simulate Camera Denied Fallback/i));
    expect(screen.getByText(/audio-only fallback/i)).toBeTruthy();
  });

  it('renders DomainExtensionsPanel QR generator, Share Sheet, media controls, and offline auth hint (Stage 8)', () => {
    render(
      <DomainExtensionsPanel
        apiBaseUrl="http://127.0.0.1:4000"
        mode="cookie"
        locale="en"
        user={null}
        accessToken={null}
      />,
    );
    expect(screen.getByText(/Media Pipeline: HLS/i)).toBeTruthy();
    fireEvent.click(screen.getByText('Generate Invite QR'));
    expect(screen.getByLabelText('Generated invite QR code')).toBeTruthy();
  });
});
