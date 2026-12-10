import * as React from 'react';
import type { LegalStatusResponse, UserProfile } from '@ffapp/contracts';
import { createFfappI18n, type SupportedLocale } from '@ffapp/core';
import { Button } from './Button';
import { apiRequestJson } from '../lib/http';

export interface LegalReacceptanceGateProps {
  apiBaseUrl: string;
  mode: 'cookie' | 'bearer';
  locale: SupportedLocale;
  user: UserProfile | null;
  accessToken: string | null;
}

export function LegalReacceptanceGate({
  apiBaseUrl,
  mode,
  locale,
  user,
  accessToken,
}: LegalReacceptanceGateProps) {
  const i18n = createFfappI18n(locale);
  const t = i18n.t.bind(i18n);

  const [status, setStatus] = React.useState<LegalStatusResponse | null>(null);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!user) {
      setStatus(null);
      return;
    }
    try {
      const res = await apiRequestJson<LegalStatusResponse>(apiBaseUrl, mode, accessToken, '/api/v1/legal/current');
      setStatus(res);
    } catch {
      // Ignore if endpoint is temporarily unavailable
    }
  }, [apiBaseUrl, mode, user, accessToken]);

  React.useEffect(() => {
    void load();
  }, [load]);

  if (!user || !status || status.pending_reacceptance.length === 0) {
    return null;
  }

  const handleAccept = async () => {
    setBusy(true);
    try {
      const updated = await apiRequestJson<LegalStatusResponse>(apiBaseUrl, mode, accessToken, '/api/v1/legal/accept', {
        method: 'POST',
        body: JSON.stringify({ doc_types: status.pending_reacceptance }),
      });
      setStatus(updated);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-gate-title"
      style={{
        border: '2px solid var(--ffapp-status-warning, #d97706)',
        borderRadius: 'var(--ffapp-radius-lg, 12px)',
        padding: '16px',
        backgroundColor: 'var(--ffapp-bg-surface, #ffffff)',
        display: 'grid',
        gap: '10px',
      }}
    >
      <strong id="legal-gate-title">{t('compliance.legalGateTitle')}</strong>
      <p style={{ margin: 0, fontSize: '13px', color: 'var(--ffapp-text-muted, #475569)' }}>
        Updated policies require confirmation ({status.pending_reacceptance.join(', ')}). Review{' '}
        <a href="/terms">{t('compliance.termsLink')}</a> and <a href="/privacy">{t('compliance.privacyLink')}</a>.
      </p>
      <Button variant="primary" type="button" disabled={busy} onClick={() => void handleAccept()}>
        {t('compliance.acceptUpdatedPolicies')}
      </Button>
    </div>
  );
}
