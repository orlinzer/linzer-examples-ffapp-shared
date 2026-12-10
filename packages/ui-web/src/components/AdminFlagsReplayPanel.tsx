import * as React from 'react';
import type {
  AnalyticsSummaryResponse,
  FeatureFlagDto,
  MinClientVersions,
  PublicConfigResponse,
  RetentionRunResponse,
  SessionReplayDto,
  UserProfile,
} from '@ffapp/contracts';
import { createFfappI18n, type SupportedLocale } from '@ffapp/core';
import { apiRequestJson } from '../lib/http';
import { Button } from './Button';
import { Card } from './SystemStatusDashboard';

export interface AdminFlagsReplayPanelProps {
  apiBaseUrl: string;
  mode: 'cookie' | 'bearer';
  locale: SupportedLocale;
  user: UserProfile | null;
  accessToken: string | null;
}

export function AdminFlagsReplayPanel({
  apiBaseUrl,
  mode,
  locale,
  user,
  accessToken,
}: AdminFlagsReplayPanelProps) {
  const i18n = createFfappI18n(locale);
  const t = i18n.t.bind(i18n);

  const [flags, setFlags] = React.useState<FeatureFlagDto[]>([]);
  const [minVersions, setMinVersions] = React.useState<MinClientVersions>({
    web: '0.1.0',
    desktop: '0.1.0',
    ios: '0.1.0',
    android: '0.1.0',
  });
  const [analyticsSummary, setAnalyticsSummary] = React.useState<AnalyticsSummaryResponse | null>(null);
  const [replays, setReplays] = React.useState<SessionReplayDto[]>([]);
  const [retentionResult, setRetentionResult] = React.useState<RetentionRunResponse | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const call = React.useCallback(
    <T,>(path: string, init?: RequestInit) => apiRequestJson<T>(apiBaseUrl, mode, accessToken, path, init),
    [apiBaseUrl, mode, accessToken],
  );

  const loadOpsData = React.useCallback(async () => {
    if (!user?.is_system_admin) return;
    try {
      const [flagsList, cfg, summary, replayList] = await Promise.all([
        call<FeatureFlagDto[]>('/api/v1/admin/flags'),
        call<PublicConfigResponse>('/api/v1/config'),
        call<AnalyticsSummaryResponse>('/api/v1/admin/analytics/summary'),
        call<SessionReplayDto[]>('/api/v1/admin/replays'),
      ]);
      setFlags(flagsList);
      setMinVersions(cfg.min_client_versions);
      setAnalyticsSummary(summary);
      setReplays(replayList);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load admin ops data');
    }
  }, [call, user]);

  React.useEffect(() => {
    void loadOpsData();
  }, [loadOpsData]);

  if (!user?.is_system_admin) {
    return null;
  }

  const handleToggleFlag = async (flag: FeatureFlagDto) => {
    try {
      const updated = await call<FeatureFlagDto>(`/api/v1/admin/flags/${encodeURIComponent(flag.key)}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: !flag.enabled, rollout_pct: !flag.enabled ? 100 : 0 }),
      });
      setFlags((prev) => prev.map((f) => (f.key === updated.key ? updated : f)));
      setStatusMessage(`Updated flag '${updated.key}' -> enabled=${String(updated.enabled)}`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Flag update failed');
    }
  };

  const handleSaveMinVersions = async () => {
    try {
      const saved = await call<MinClientVersions>('/api/v1/admin/min-versions', {
        method: 'PUT',
        body: JSON.stringify(minVersions),
      });
      setMinVersions(saved);
      setStatusMessage(`Saved minimum client versions (web >= ${saved.web}).`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Min version update failed');
    }
  };

  const handleRunRetention = async () => {
    try {
      const res = await call<RetentionRunResponse>('/api/v1/admin/retention/run', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setRetentionResult(res);
      setStatusMessage(
        `Retention purge completed: tokens=${res.expired_tokens_deleted}, trash=${res.aged_trash_deleted}, partitions=${res.audit_partitions_checked}.`,
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Retention run failed');
    }
  };

  return (
    <Card title={`${t('ops.flagsTab')} & ${t('ops.replaysTab')} (Stage 6)`}>
      <div style={{ display: 'grid', gap: '12px', fontSize: '12px' }}>
        {errorMessage ? (
          <p role="alert" style={{ margin: 0, color: 'var(--ffapp-status-danger, #b91c1c)' }}>
            {errorMessage}
          </p>
        ) : null}
        {statusMessage ? (
          <p role="status" style={{ margin: 0, color: 'var(--ffapp-status-success, #047857)' }}>
            {statusMessage}
          </p>
        ) : null}

        <div>
          <strong>Feature Flags &amp; Percentage Rollouts</strong>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
            {flags.map((f) => (
              <Button key={f.key} variant="secondary" onClick={() => void handleToggleFlag(f)}>
                {f.key}: {f.enabled ? `ON (${f.rollout_pct}%)` : 'OFF'}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <strong>Minimum Client Versions (HTTP 426 Force-Update Gate)</strong>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginTop: '6px' }}>
            {(['web', 'desktop', 'ios', 'android'] as const).map((plat) => (
              <label key={plat}>
                {plat}:{' '}
                <input
                  type="text"
                  value={minVersions[plat]}
                  onChange={(e) => setMinVersions((prev) => ({ ...prev, [plat]: e.target.value }))}
                  style={{ width: '68px', padding: '4px 6px' }}
                />
              </label>
            ))}
            <Button variant="secondary" onClick={() => void handleSaveMinVersions()}>
              Save Min Versions
            </Button>
          </div>
        </div>

        <div>
          <strong>Data Retention Purge (`ffapp_retention`)</strong>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '6px' }}>
            <Button variant="secondary" onClick={() => void handleRunRetention()}>
              {t('ops.runRetention')}
            </Button>
            {retentionResult ? (
              <span>
                Last run: {retentionResult.ran_at} (partitions checked: {retentionResult.audit_partitions_checked})
              </span>
            ) : null}
          </div>
        </div>

        {analyticsSummary ? (
          <div>
            <strong>Consent-Gated Analytics Funnel Summary:</strong> Total {analyticsSummary.total_events} events · Avg
            dwell {analyticsSummary.avg_dwell_ms}ms
          </div>
        ) : null}

        <div>
          <strong>{t('ops.replaysTab')} ({replays.length})</strong>
          {replays.length === 0 ? (
            <p style={{ margin: '4px 0 0 0', color: 'var(--ffapp-text-muted, #475569)' }}>
              No consent-gated session replays recorded yet.
            </p>
          ) : (
            <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
              {replays.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <code>{r.route}</code> ({r.duration_ms}ms, {r.event_count} masked events, pii_scrubbed=
                  {String(r.pii_scrubbed)})
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}
