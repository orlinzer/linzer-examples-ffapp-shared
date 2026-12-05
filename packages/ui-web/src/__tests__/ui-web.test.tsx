// @vitest-environment jsdom
import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SystemStatusDashboard } from '../index';

describe('@ffapp/ui-web', () => {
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
