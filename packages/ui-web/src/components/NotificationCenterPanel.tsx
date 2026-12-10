import * as React from 'react';
import type {
  NotificationCenterPreferences,
  NotificationListResponse,
  PushTokenRecord,
  UserProfile,
} from '@ffapp/contracts';
import { createFfappI18n, getPermissionRationale, type SupportedLocale } from '@ffapp/core';
import { Bell, BellOff, CheckCheck } from 'lucide-react';
import { Button } from './Button';
import { Card } from './SystemStatusDashboard';
import { apiRequestJson } from '../lib/http';

export interface NotificationCenterPanelProps {
  apiBaseUrl: string;
  mode: 'cookie' | 'bearer';
  locale: SupportedLocale;
  user: UserProfile | null;
  accessToken: string | null;
}

export function NotificationCenterPanel({
  apiBaseUrl,
  mode,
  locale,
  user,
  accessToken,
}: NotificationCenterPanelProps) {
  const i18n = createFfappI18n(locale);
  const t = i18n.t.bind(i18n);
  const rationale = getPermissionRationale('notifications', locale);

  const [inbox, setInbox] = React.useState<NotificationListResponse | null>(null);
  const [unreadOnly, setUnreadOnly] = React.useState(false);
  const [prefs, setPrefs] = React.useState<NotificationCenterPreferences | null>(null);
  const [tokens, setTokens] = React.useState<PushTokenRecord[]>([]);
  const [showRationale, setShowRationale] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const call = React.useCallback(
    <T,>(path: string, init?: RequestInit) => apiRequestJson<T>(apiBaseUrl, mode, accessToken, path, init),
    [apiBaseUrl, mode, accessToken],
  );

  const refreshAll = React.useCallback(async () => {
    if (!user) return;
    try {
      const [inboxData, prefsData, tokenData] = await Promise.all([
        call<NotificationListResponse>(`/api/v1/notifications?unread_only=${unreadOnly ? 'true' : 'false'}`),
        call<NotificationCenterPreferences>('/api/v1/notifications/preferences'),
        call<PushTokenRecord[]>('/api/v1/push-tokens'),
      ]);
      setInbox(inboxData);
      setPrefs(prefsData);
      setTokens(tokenData);
    } catch {
      // Ignore transient errors
    }
  }, [call, unreadOnly, user]);

  React.useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  if (!user) {
    return null;
  }

  const handleEnablePush = async () => {
    setShowRationale(false);
    try {
      const regToken = `web-vapid-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      await call('/api/v1/push-tokens', {
        method: 'POST',
        body: JSON.stringify({ platform: 'web_vapid', token: regToken }),
      });
      setNotice('Web Push token registered (dev VAPID channel ready).');
      await refreshAll();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Push registration failed');
    }
  };

  return (
    <Card title={`${t('notifications.heading')} (${inbox?.unread_count ?? 0} unread)`}>
      <div style={{ display: 'grid', gap: '12px' }}>
        {notice ? (
          <p role="status" style={{ margin: 0, fontSize: '12px', color: 'var(--ffapp-status-success, #047857)' }}>
            {notice}
          </p>
        ) : null}

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button variant={unreadOnly ? 'secondary' : 'primary'} type="button" onClick={() => setUnreadOnly(false)}>
            All ({inbox?.items.length ?? 0})
          </Button>
          <Button variant={unreadOnly ? 'primary' : 'secondary'} type="button" onClick={() => setUnreadOnly(true)}>
            Unread ({inbox?.unread_count ?? 0})
          </Button>
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              void (async () => {
                await call('/api/v1/notifications/read-all', { method: 'POST', body: JSON.stringify({}) });
                await refreshAll();
              })();
            }}
          >
            <CheckCheck size={14} aria-hidden="true" />
            {t('notifications.markAllRead')}
          </Button>
          <Button variant="secondary" type="button" onClick={() => setShowRationale((prev) => !prev)}>
            <Bell size={14} aria-hidden="true" />
            {t('notifications.enablePush')}
          </Button>
        </div>

        {showRationale ? (
          <div
            style={{
              padding: '10px',
              borderRadius: '8px',
              border: '1px solid var(--ffapp-border-default, #cbd5e1)',
              backgroundColor: 'var(--ffapp-bg-canvas, #f8fafc)',
              display: 'grid',
              gap: '6px',
              fontSize: '12px',
            }}
          >
            <strong>{rationale.title}</strong>
            <p style={{ margin: 0 }}>{rationale.rationale}</p>
            <p style={{ margin: 0, color: 'var(--ffapp-text-muted, #475569)' }}>{rationale.denialRecovery}</p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button variant="primary" type="button" onClick={() => void handleEnablePush()}>
                {rationale.primaryActionLabel}
              </Button>
              <Button variant="secondary" type="button" onClick={() => setShowRationale(false)}>
                Dismiss
              </Button>
            </div>
          </div>
        ) : null}

        {inbox && inbox.items.length > 0 ? (
          <div style={{ display: 'grid', gap: '8px' }}>
            {inbox.items.map((n) => (
              <div
                key={n.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px',
                  borderRadius: '8px',
                  border: '1px solid var(--ffapp-border-default, #cbd5e1)',
                }}
              >
                <div style={{ display: 'grid', gap: '2px' }}>
                  <strong style={{ fontSize: '13px' }}>
                    [{n.category}] {n.title} {n.read_at ? '' : '• NEW'}
                  </strong>
                  <span style={{ fontSize: '12px', color: 'var(--ffapp-text-muted, #475569)' }}>{n.body}</span>
                </div>
                {!n.read_at ? (
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => {
                      void (async () => {
                        await call(`/api/v1/notifications/${n.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ read: true }),
                        });
                        await refreshAll();
                      })();
                    }}
                  >
                    Mark Read
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--ffapp-text-muted, #475569)' }}>
            {t('notifications.empty')}
          </p>
        )}

        {prefs ? (
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', fontSize: '12px' }}>
            <span>
              <BellOff size={13} aria-hidden="true" /> Quiet Hours: {prefs.quiet_start ?? 'Off'} – {prefs.quiet_end ?? 'Off'}
            </span>
            <span>Push Tokens: {tokens.filter((tk) => !tk.revoked_at).length}</span>
            <Button
              variant="secondary"
              type="button"
              onClick={() => {
                void (async () => {
                  await call('/api/v1/notifications/preferences', {
                    method: 'PUT',
                    body: JSON.stringify({
                      quiet_start: prefs.quiet_start ? null : '22:00',
                      quiet_end: prefs.quiet_end ? null : '07:00',
                    }),
                  });
                  await refreshAll();
                })();
              }}
            >
              {prefs.quiet_start ? 'Disable Quiet Hours' : 'Set DND 22:00–07:00'}
            </Button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
