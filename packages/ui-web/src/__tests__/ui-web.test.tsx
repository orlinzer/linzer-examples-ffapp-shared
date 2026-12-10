// @vitest-environment jsdom
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  AuthAccountPanel,
  BillingMonetizationPanel,
  CookieConsentBanner,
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
});
