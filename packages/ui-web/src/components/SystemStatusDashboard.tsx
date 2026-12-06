import * as React from 'react';
import type { DependencyStatus, ReadinessResponse, SystemMetaResponse } from '@ffapp/contracts';
import { createFfappI18n, getDirection, type SupportedLocale } from '@ffapp/core';
import { Globe, Moon, RefreshCw, Server, Sun } from 'lucide-react';
import { Button } from './Button';

export function StatusPill({ status, label }: { status: DependencyStatus; label: string }) {
  const colorVar =
    status === 'ok'
      ? 'var(--ffapp-status-success, #047857)'
      : status === 'degraded'
        ? 'var(--ffapp-status-warn, #b45309)'
        : 'var(--ffapp-status-danger, #be123c)';

  return (
    <span
      role="status"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        paddingInline: '10px',
        paddingBlock: '4px',
        borderRadius: 'var(--ffapp-radius-full, 9999px)',
        border: `1px solid ${colorVar}`,
        color: colorVar,
        fontSize: '12px',
        fontWeight: 600,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: '8px',
          height: '8px',
          borderRadius: '9999px',
          backgroundColor: colorVar,
        }}
      />
      {label}
    </span>
  );
}

export function Card({
  title,
  className,
  children,
}: {
  title?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={className}
      style={{
        backgroundColor: 'var(--ffapp-bg-surface, #ffffff)',
        color: 'var(--ffapp-text-primary, #0f172a)',
        border: '1px solid var(--ffapp-border-default, #cbd5e1)',
        borderRadius: 'var(--ffapp-radius-lg, 14px)',
        padding: 'var(--ffapp-space-6, 24px)',
        textAlign: 'start',
      }}
    >
      {title ? (
        <h2 style={{ marginTop: 0, marginBottom: '12px', fontSize: '18px', fontWeight: 700 }}>
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

export interface SystemStatusViewProps {
  meta: SystemMetaResponse | null;
  readiness: ReadinessResponse | null;
  locale: SupportedLocale;
  theme: 'light' | 'dark';
  clientLabel: string;
  errorMessage?: string | null;
  onToggleTheme?: () => void;
  onToggleLocale?: () => void;
  onRefresh?: () => void;
  children?: React.ReactNode;
}

export function SystemStatusDashboard({
  meta,
  readiness,
  locale,
  theme,
  clientLabel,
  errorMessage,
  onToggleTheme,
  onToggleLocale,
  onRefresh,
  children,
}: SystemStatusViewProps) {
  const i18n = createFfappI18n(locale);
  const dir = getDirection(locale);
  const t = i18n.t.bind(i18n);

  return (
    <div
      dir={dir}
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--ffapp-bg-canvas, #f8fafc)',
        color: 'var(--ffapp-text-primary, #0f172a)',
        padding: 'var(--ffapp-space-6, 24px)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div style={{ maxWidth: '880px', marginInline: 'auto', display: 'grid', gap: '20px' }}>
        <header
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ffapp-accent-primary, #4338ca)' }}>
              {t('common.stageBadge')} • {clientLabel}
            </div>
            <h1 style={{ margin: '4px 0 4px', fontSize: '28px', fontWeight: 800 }}>
              {t('common.brand')}
            </h1>
            <p style={{ margin: 0, color: 'var(--ffapp-text-muted, #475569)', fontSize: '15px' }}>
              {t('common.tagline')}
            </p>
          </div>
          <nav aria-label="Workspace controls" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {onToggleTheme ? (
              <Button variant="secondary" type="button" onClick={onToggleTheme}>
                {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
                {theme === 'dark' ? t('common.themeLight') : t('common.themeDark')}
              </Button>
            ) : null}
            {onToggleLocale ? (
              <Button variant="secondary" type="button" onClick={onToggleLocale}>
                <Globe size={16} aria-hidden="true" />
                {t('common.localeToggle')}
              </Button>
            ) : null}
            {onRefresh ? (
              <Button variant="primary" type="button" onClick={onRefresh}>
                <RefreshCw size={16} aria-hidden="true" />
                {t('common.refresh')}
              </Button>
            ) : null}
          </nav>
        </header>

        <main style={{ display: 'grid', gap: '16px' }}>
          {errorMessage ? (
            <Card title="Gateway Connectivity Notice">
              <p role="alert" style={{ margin: 0, color: 'var(--ffapp-status-danger, #be123c)' }}>
                {errorMessage}
              </p>
            </Card>
          ) : null}

          <Card title={t('status.heading')}>
            <div style={{ display: 'grid', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Server size={16} aria-hidden="true" />
                  {t('status.gatewayLabel')}
                </span>
                <StatusPill
                  status={readiness?.status ?? 'down'}
                  label={readiness ? t(`status.${readiness.status}`) : t('status.down')}
                />
              </div>

              {readiness
                ? Object.entries(readiness.checks).map(([key, check]) => (
                    <div
                      key={key}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: '8px',
                        borderTop: '1px solid var(--ffapp-border-default, #cbd5e1)',
                      }}
                    >
                      <span>{key}</span>
                      <StatusPill
                        status={check.status}
                        label={
                          check.latency_ms !== undefined
                            ? `${t(`status.${check.status}`)} (${check.latency_ms}ms)`
                            : t(`status.${check.status}`)
                        }
                      />
                    </div>
                  ))
                : null}
            </div>
          </Card>

          {meta ? (
            <Card title="Architecture & Seed Baseline">
              <dl
                style={{
                  margin: 0,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '12px',
                }}
              >
                <div>
                  <dt style={{ fontSize: '12px', color: 'var(--ffapp-text-muted, #475569)' }}>Edge Proxy</dt>
                  <dd style={{ marginInlineStart: 0, fontWeight: 700 }}>{meta.architecture.edge_proxy}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: '12px', color: 'var(--ffapp-text-muted, #475569)' }}>Gateway</dt>
                  <dd style={{ marginInlineStart: 0, fontWeight: 700 }}>{meta.architecture.gateway}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: '12px', color: 'var(--ffapp-text-muted, #475569)' }}>Business Logic</dt>
                  <dd style={{ marginInlineStart: 0, fontWeight: 700 }}>{meta.architecture.business_logic}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: '12px', color: 'var(--ffapp-text-muted, #475569)' }}>
                    {t('status.seededPersonas')}
                  </dt>
                  <dd style={{ marginInlineStart: 0, fontWeight: 700 }}>{meta.seeded_personas}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: '12px', color: 'var(--ffapp-text-muted, #475569)' }}>
                    {t('status.seededWorkspaces')}
                  </dt>
                  <dd style={{ marginInlineStart: 0, fontWeight: 700 }}>{meta.seeded_workspaces}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: '12px', color: 'var(--ffapp-text-muted, #475569)' }}>Version</dt>
                  <dd style={{ marginInlineStart: 0, fontWeight: 700 }}>{meta.version}</dd>
                </div>
              </dl>
            </Card>
          ) : null}

          {children}
        </main>
      </div>
    </div>
  );
}
