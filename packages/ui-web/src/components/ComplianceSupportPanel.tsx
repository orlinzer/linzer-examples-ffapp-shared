import * as React from 'react';
import type {
  ApiKeySummary,
  CreateApiKeyResponse,
  OutboundWebhookSummary,
  SupportTicketDto,
  UserProfile,
} from '@ffapp/contracts';
import { createFfappI18n, type SupportedLocale } from '@ffapp/core';
import { Button } from './Button';
import { Card } from './SystemStatusDashboard';
import { apiRequestJson } from '../lib/http';

export interface ComplianceSupportPanelProps {
  apiBaseUrl: string;
  mode: 'cookie' | 'bearer';
  locale: SupportedLocale;
  user: UserProfile | null;
  accessToken: string | null;
}

export function ComplianceSupportPanel({
  apiBaseUrl,
  mode,
  locale,
  user,
  accessToken,
}: ComplianceSupportPanelProps) {
  const i18n = createFfappI18n(locale);
  const t = i18n.t.bind(i18n);

  const activeWorkspaceId = user?.workspaces[0]?.id ?? null;
  const [apiKeys, setApiKeys] = React.useState<ApiKeySummary[]>([]);
  const [webhooks, setWebhooks] = React.useState<OutboundWebhookSummary[]>([]);
  const [newKeyName, setNewKeyName] = React.useState('');
  const [createdKeyToken, setCreatedKeyToken] = React.useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = React.useState('https://hooks.example.org/linzer');
  const [ticketSubject, setTicketSubject] = React.useState('');
  const [ticketBody, setTicketBody] = React.useState('');
  const [reportTargetId, setReportTargetId] = React.useState('');
  const [reportReason, setReportReason] = React.useState('');
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  const call = React.useCallback(
    <T,>(path: string, init?: RequestInit) => apiRequestJson<T>(apiBaseUrl, mode, accessToken, path, init),
    [apiBaseUrl, mode, accessToken],
  );

  const loadWorkspaceIntegrations = React.useCallback(async () => {
    if (!user || !activeWorkspaceId) return;
    try {
      const [keys, hooks] = await Promise.all([
        call<ApiKeySummary[]>(`/api/v1/workspaces/${activeWorkspaceId}/api-keys`),
        call<OutboundWebhookSummary[]>(`/api/v1/workspaces/${activeWorkspaceId}/webhooks`),
      ]);
      setApiKeys(keys);
      setWebhooks(hooks);
    } catch {
      // Viewer role may lack permission; ignore quietly
    }
  }, [activeWorkspaceId, call, user]);

  React.useEffect(() => {
    void loadWorkspaceIntegrations();
  }, [loadWorkspaceIntegrations]);

  if (!user) {
    return null;
  }

  return (
    <Card title="Integrations, Moderation Report & Support (Stage 4)">
      <div style={{ display: 'grid', gap: '12px' }}>
        {statusMessage ? (
          <p role="status" style={{ margin: 0, fontSize: '12px', color: 'var(--ffapp-status-success, #047857)' }}>
            {statusMessage}
          </p>
        ) : null}

        {activeWorkspaceId ? (
          <div style={{ display: 'grid', gap: '8px' }}>
            <strong style={{ fontSize: '13px' }}>Scoped API Keys &amp; Outbound Webhooks ({apiKeys.length} keys / {webhooks.length} hooks)</strong>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                aria-label="New API Key Name"
                placeholder="API key name"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--ffapp-border-default, #cbd5e1)' }}
              />
              <Button
                variant="secondary"
                type="button"
                onClick={() => {
                  void (async () => {
                    const res = await call<CreateApiKeyResponse>(`/api/v1/workspaces/${activeWorkspaceId}/api-keys`, {
                      method: 'POST',
                      body: JSON.stringify({ name: newKeyName || 'CLI Automation Key', scopes: ['workspace:read'] }),
                    });
                    setCreatedKeyToken(res.plaintext_key);
                    setNewKeyName('');
                    await loadWorkspaceIntegrations();
                  })();
                }}
              >
                Create Scoped Key
              </Button>
            </div>
            {createdKeyToken ? (
              <code style={{ fontSize: '11px', wordBreak: 'break-all' }}>
                Copy once: {createdKeyToken}
              </code>
            ) : null}

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                aria-label="Webhook Target URL"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--ffapp-border-default, #cbd5e1)', minWidth: '240px' }}
              />
              <Button
                variant="secondary"
                type="button"
                onClick={() => {
                  void (async () => {
                    try {
                      await call(`/api/v1/workspaces/${activeWorkspaceId}/webhooks`, {
                        method: 'POST',
                        body: JSON.stringify({ url: webhookUrl, events: ['item.created'] }),
                      });
                      setStatusMessage('Outbound HMAC webhook registered.');
                      await loadWorkspaceIntegrations();
                    } catch (err) {
                      setStatusMessage(err instanceof Error ? err.message : 'Webhook failed');
                    }
                  })();
                }}
              >
                Register Webhook
              </Button>
            </div>
          </div>
        ) : null}

        <div style={{ display: 'grid', gap: '6px' }}>
          <strong style={{ fontSize: '13px' }}>Support Ticket (Trace Attached) &amp; UGC Safety Report</strong>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              aria-label="Support Subject"
              placeholder="Support subject"
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--ffapp-border-default, #cbd5e1)' }}
            />
            <input
              aria-label="Support Details"
              placeholder="Describe issue (10+ chars)"
              value={ticketBody}
              onChange={(e) => setTicketBody(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--ffapp-border-default, #cbd5e1)', minWidth: '220px' }}
            />
            <Button
              variant="secondary"
              type="button"
              onClick={() => {
                void (async () => {
                  const res = await call<SupportTicketDto>('/api/v1/support/tickets', {
                    method: 'POST',
                    body: JSON.stringify({
                      subject: ticketSubject || 'Support Request',
                      body: ticketBody || 'Requesting assistance with workspace configuration.',
                      app_version: '0.4.0',
                      os_info: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 80) : 'client',
                    }),
                  });
                  setTicketSubject('');
                  setTicketBody('');
                  setStatusMessage(`Support ticket ${res.id.slice(0, 8)} created (trace: ${res.trace_id}).`);
                })();
              }}
            >
              Submit Support Ticket
            </Button>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              aria-label="Report Item or User ID"
              placeholder="Target ID to report"
              value={reportTargetId}
              onChange={(e) => setReportTargetId(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--ffapp-border-default, #cbd5e1)' }}
            />
            <input
              aria-label="Moderation Reason"
              placeholder="Reason (3+ chars)"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--ffapp-border-default, #cbd5e1)' }}
            />
            <Button
              variant="secondary"
              type="button"
              onClick={() => {
                void (async () => {
                  await call('/api/v1/reports', {
                    method: 'POST',
                    body: JSON.stringify({
                      tenant_id: activeWorkspaceId ?? undefined,
                      target_type: 'item',
                      target_id: reportTargetId || 'item-flagged',
                      reason: reportReason || 'Inappropriate content report',
                    }),
                  });
                  setReportTargetId('');
                  setReportReason('');
                  setStatusMessage('UGC report queued for admin moderation review.');
                })();
              }}
            >
              Submit UGC Report
            </Button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '12px' }}>
          <a href="/help">{t('compliance.helpLink')}</a>
          <a href="/status">{t('compliance.statusLink')}</a>
          <a href="/licenses">{t('compliance.licensesLink')}</a>
          <a href="/privacy">{t('compliance.privacyLink')}</a>
          <a href="/terms">{t('compliance.termsLink')}</a>
          <a href="/imprint">{t('compliance.imprintLink')}</a>
        </div>
      </div>
    </Card>
  );
}
