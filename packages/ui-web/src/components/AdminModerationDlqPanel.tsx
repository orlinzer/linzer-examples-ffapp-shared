import * as React from 'react';
import type { DlqJobDto, UgcReportDto, UserProfile } from '@ffapp/contracts';
import type { SupportedLocale } from '@ffapp/core';
import { Button } from './Button';
import { Card } from './SystemStatusDashboard';
import { apiRequestJson } from '../lib/http';

export interface AdminModerationDlqPanelProps {
  apiBaseUrl: string;
  mode: 'cookie' | 'bearer';
  locale: SupportedLocale;
  user: UserProfile | null;
  accessToken: string | null;
}

export function AdminModerationDlqPanel({
  apiBaseUrl,
  mode,
  user,
  accessToken,
}: AdminModerationDlqPanelProps) {
  const [tab, setTab] = React.useState<'moderation' | 'dlq'>('moderation');
  const [reports, setReports] = React.useState<UgcReportDto[]>([]);
  const [dlqJobs, setDlqJobs] = React.useState<DlqJobDto[]>([]);
  const [notice, setNotice] = React.useState<string | null>(null);

  const call = React.useCallback(
    <T,>(path: string, init?: RequestInit) => apiRequestJson<T>(apiBaseUrl, mode, accessToken, path, init),
    [apiBaseUrl, mode, accessToken],
  );

  const loadData = React.useCallback(async () => {
    if (!user?.is_system_admin) return;
    try {
      const [rep, dlq] = await Promise.all([
        call<UgcReportDto[]>('/api/v1/admin/moderation'),
        call<DlqJobDto[]>('/api/v1/admin/dlq'),
      ]);
      setReports(rep);
      setDlqJobs(dlq);
    } catch {
      // Ignore unauthorized edge states before login
    }
  }, [call, user]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  if (!user?.is_system_admin) {
    return null;
  }

  return (
    <Card title="Admin Stage 4 — Moderation Queue & DLQ Replay">
      <div style={{ display: 'grid', gap: '12px' }}>
        {notice ? (
          <p role="status" style={{ margin: 0, fontSize: '12px', color: 'var(--ffapp-status-success, #047857)' }}>
            {notice}
          </p>
        ) : null}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button variant={tab === 'moderation' ? 'primary' : 'secondary'} type="button" onClick={() => setTab('moderation')}>
            Moderation Queue ({reports.length})
          </Button>
          <Button variant={tab === 'dlq' ? 'primary' : 'secondary'} type="button" onClick={() => setTab('dlq')}>
            DLQ Replay ({dlqJobs.length})
          </Button>
        </div>

        {tab === 'moderation' ? (
          <div style={{ display: 'grid', gap: '8px' }}>
            {reports.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13px' }}>No pending moderation reports.</p>
            ) : (
              reports.map((r) => (
                <div
                  key={r.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px',
                    border: '1px solid var(--ffapp-border-default, #cbd5e1)',
                    borderRadius: '8px',
                  }}
                >
                  <span style={{ fontSize: '12px' }}>
                    [{r.status}] {r.target_type}:{r.target_id} — {r.reason}
                  </span>
                  {r.status === 'open' ? (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <Button
                        variant="primary"
                        type="button"
                        onClick={() => {
                          void (async () => {
                            await call(`/api/v1/admin/moderation/${r.id}/resolve`, {
                              method: 'POST',
                              body: JSON.stringify({ status: 'resolved', resolution_note: 'Reviewed by system admin' }),
                            });
                            setNotice(`Resolved report ${r.id.slice(0, 8)}`);
                            await loadData();
                          })();
                        }}
                      >
                        Resolve
                      </Button>
                      <Button
                        variant="secondary"
                        type="button"
                        onClick={() => {
                          void (async () => {
                            await call(`/api/v1/admin/moderation/${r.id}/resolve`, {
                              method: 'POST',
                              body: JSON.stringify({ status: 'dismissed', resolution_note: 'No violation found' }),
                            });
                            setNotice(`Dismissed report ${r.id.slice(0, 8)}`);
                            await loadData();
                          })();
                        }}
                      >
                        Dismiss
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '8px' }}>
            {dlqJobs.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13px' }}>Dead-letter queue is empty.</p>
            ) : (
              dlqJobs.map((j) => (
                <div
                  key={j.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px',
                    border: '1px solid var(--ffapp-border-default, #cbd5e1)',
                    borderRadius: '8px',
                  }}
                >
                  <span style={{ fontSize: '12px' }}>
                    [{j.status}] {j.queue_name}/{j.job_type} — {j.error_message}
                  </span>
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => {
                      void (async () => {
                        await call(`/api/v1/admin/dlq/${j.id}/replay`, {
                          method: 'POST',
                          body: JSON.stringify({}),
                        });
                        setNotice(`Replayed DLQ job ${j.id.slice(0, 8)}`);
                        await loadData();
                      })();
                    }}
                  >
                    Replay
                  </Button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
