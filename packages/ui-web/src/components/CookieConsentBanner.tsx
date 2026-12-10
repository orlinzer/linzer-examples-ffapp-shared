import * as React from 'react';
import {
  createConsentStore,
  createFfappI18n,
  loadConsentFromStorage,
  saveConsentToStorage,
  type SupportedLocale,
} from '@ffapp/core';
import type { UserConsentRecord } from '@ffapp/contracts';
import { Button } from './Button';
import { apiRequestJson } from '../lib/http';

export interface CookieConsentBannerProps {
  apiBaseUrl: string;
  locale: SupportedLocale;
  onConsentChanged?: (consent: { analytics: boolean; replay: boolean; advertising: boolean }) => void;
}

export function CookieConsentBanner({ apiBaseUrl, locale, onConsentChanged }: CookieConsentBannerProps) {
  const i18n = createFfappI18n(locale);
  const t = i18n.t.bind(i18n);

  const [store] = React.useState(() => createConsentStore());
  const [snap, setSnap] = React.useState(() => store.getState());
  const [expanded, setExpanded] = React.useState(false);

  React.useEffect(() => {
    const saved = loadConsentFromStorage();
    if (saved) {
      store.getState().setConsent({
        analytics: saved.analytics,
        replay: saved.replay,
        advertising: saved.advertising,
      });
      setSnap(store.getState());
      onConsentChanged?.({
        analytics: saved.analytics,
        replay: saved.replay,
        advertising: saved.advertising,
      });
    }
    return store.subscribe((next) => setSnap(next));
  }, [store]);

  const persistChoice = async (next: { analytics: boolean; replay: boolean; advertising: boolean }) => {
    store.getState().setConsent(next);
    const updated = store.getState();
    saveConsentToStorage(updated);
    setExpanded(false);
    onConsentChanged?.(next);

    try {
      let anonId = 'anon-web';
      if (typeof window !== 'undefined' && window.localStorage) {
        const existing = window.localStorage.getItem('ffapp-anon-id');
        if (existing) {
          anonId = existing;
        } else {
          anonId = `anon-${Math.random().toString(36).slice(2, 12)}`;
          window.localStorage.setItem('ffapp-anon-id', anonId);
        }
      }
      await apiRequestJson<UserConsentRecord>(apiBaseUrl, 'cookie', null, '/api/v1/consent', {
        method: 'PUT',
        body: JSON.stringify({
          anon_subject_id: anonId,
          analytics: next.analytics,
          replay: next.replay,
          advertising: next.advertising,
        }),
      });
    } catch {
      // Offline/local fallback remains safely saved in localStorage
    }
  };

  if (snap.decided && !expanded) {
    return (
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button variant="secondary" type="button" onClick={() => setExpanded(true)}>
          Cookie Preferences (Analytics: {snap.analytics ? 'On' : 'Off'})
        </Button>
      </div>
    );
  }

  return (
    <aside
      aria-label={t('compliance.cookieTitle')}
      style={{
        backgroundColor: 'var(--ffapp-bg-surface, #ffffff)',
        border: '1px solid var(--ffapp-border-default, #cbd5e1)',
        borderRadius: 'var(--ffapp-radius-lg, 12px)',
        padding: '16px',
        display: 'grid',
        gap: '10px',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.08)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <strong>{t('compliance.cookieTitle')}</strong>
        <a href="/privacy" style={{ fontSize: '12px', color: 'var(--ffapp-accent-primary, #4338ca)' }}>
          {t('compliance.privacyLink')}
        </a>
      </div>
      <p style={{ margin: 0, fontSize: '13px', color: 'var(--ffapp-text-muted, #475569)' }}>
        Essential security &amp; session cookies stay active. Optional analytics, replay, and ad slots stay disabled until you opt in.
      </p>
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '12px' }}>
        <label>
          <input type="checkbox" checked readOnly /> Essential (Always On)
        </label>
        <label>
          <input
            type="checkbox"
            checked={snap.analytics}
            onChange={(e) => store.getState().setConsent({ analytics: e.target.checked })}
          />{' '}
          Analytics
        </label>
        <label>
          <input
            type="checkbox"
            checked={snap.replay}
            onChange={(e) => store.getState().setConsent({ replay: e.target.checked })}
          />{' '}
          Session Replay
        </label>
        <label>
          <input
            type="checkbox"
            checked={snap.advertising}
            onChange={(e) => store.getState().setConsent({ advertising: e.target.checked })}
          />{' '}
          Advertising
        </label>
      </div>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <Button
          variant="primary"
          type="button"
          onClick={() => void persistChoice({ analytics: false, replay: false, advertising: false })}
        >
          {t('compliance.rejectNonEssential')}
        </Button>
        <Button
          variant="primary"
          type="button"
          onClick={() => void persistChoice({ analytics: true, replay: true, advertising: true })}
        >
          {t('compliance.acceptAll')}
        </Button>
        <Button
          variant="secondary"
          type="button"
          onClick={() =>
            void persistChoice({
              analytics: snap.analytics,
              replay: snap.replay,
              advertising: snap.advertising,
            })
          }
        >
          Save Selection
        </Button>
      </div>
    </aside>
  );
}
