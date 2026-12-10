import * as React from 'react';
import type {
  CalendarIcsResponse,
  GeoNearbyItemDto,
  UserProfile,
  VoiceTranscribeResponse,
} from '@ffapp/contracts';
import {
  buildQrSvgPayload,
  createFfappI18n,
  resolveAdaptiveMediaPlayback,
  type SupportedLocale,
} from '@ffapp/core';
import { apiRequestJson } from '../lib/http';
import { Button } from './Button';
import { Card } from './SystemStatusDashboard';

export interface DomainExtensionsPanelProps {
  apiBaseUrl: string;
  mode: 'cookie' | 'bearer';
  locale: SupportedLocale;
  user: UserProfile | null;
  accessToken: string | null;
  onCheckDesktopUpdate?: () => Promise<string>;
}

export function DomainExtensionsPanel({
  apiBaseUrl,
  mode,
  locale,
  user,
  accessToken,
  onCheckDesktopUpdate,
}: DomainExtensionsPanelProps) {
  const i18n = createFfappI18n(locale);
  const t = i18n.t.bind(i18n);

  const workspaces = user?.workspaces ?? [];
  const [selectedWid, setSelectedWid] = React.useState<string>('');
  const [nearbyItems, setNearbyItems] = React.useState<GeoNearbyItemDto[]>([]);
  const [icsPreview, setIcsPreview] = React.useState<string | null>(null);
  const [qrSvg, setQrSvg] = React.useState<string | null>(null);
  const [voiceNoteText, setVoiceNoteText] = React.useState('Voice summary: verify PostGIS radius index.');
  const [voiceResult, setVoiceResult] = React.useState<VoiceTranscribeResponse | null>(null);
  const [mediaInfo] = React.useState(() => resolveAdaptiveMediaPlayback('https://cdn.linzerhub.local/demo.m3u8'));
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (workspaces.length > 0 && !workspaces.some((w) => w.id === selectedWid)) {
      setSelectedWid(workspaces[0]!.id);
    }
  }, [workspaces, selectedWid]);

  const call = React.useCallback(
    <T,>(path: string, init?: RequestInit) => apiRequestJson<T>(apiBaseUrl, mode, accessToken, path, init),
    [apiBaseUrl, mode, accessToken],
  );

  const handleNearbySearch = async () => {
    if (!selectedWid) return;
    setErrorMsg(null);
    try {
      const items = await call<GeoNearbyItemDto[]>(
        `/api/v1/workspaces/${selectedWid}/geo/nearby?lat=37.7749&lng=-122.4194&radius_km=25`,
      );
      setNearbyItems(items);
      setStatusMsg(`PostGIS query returned ${items.length} nearby item(s).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PostGIS search failed');
    }
  };

  const handleExportIcs = async () => {
    if (!selectedWid) return;
    setErrorMsg(null);
    try {
      const res = await call<CalendarIcsResponse>(`/api/v1/workspaces/${selectedWid}/calendar/ics`, {
        method: 'POST',
        body: JSON.stringify({
          title: 'Linzer Hub Weekly Sync',
          description: 'Recurring architecture standup',
          start_iso: '2026-12-15T09:00:00.000Z',
          duration_minutes: 30,
          rrule: 'FREQ=WEEKLY;INTERVAL=1;COUNT=3',
          count: 3,
        }),
      });
      setIcsPreview(res.ics);
      setStatusMsg(`Generated RFC 5545 .ics (${res.occurrences.length} recurring occurrences).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ICS generation failed');
    }
  };

  const handleVoiceDictate = async () => {
    if (!selectedWid) return;
    setErrorMsg(null);
    try {
      const res = await call<VoiceTranscribeResponse>(`/api/v1/workspaces/${selectedWid}/voice/transcribe`, {
        method: 'POST',
        body: JSON.stringify({
          hint_text: voiceNoteText,
          language: locale,
        }),
      });
      setVoiceResult(res);
      setStatusMsg(`Transcribed via ${res.provider} (${res.duration_ms}ms).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Voice transcription failed');
    }
  };

  const handleGenerateQr = () => {
    const deepLink = `linzerhub://workspace/${selectedWid || 'showcase'}?ref=qr_invite`;
    setQrSvg(buildQrSvgPayload(deepLink, 126));
    setStatusMsg(`Generated offline QR code for ${deepLink}.`);
  };

  const handleShareSheet = async () => {
    const shareUrl = `https://localhost:8443/hub/linzer-public-showcase`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Linzer Hub', url: shareUrl });
        setStatusMsg('Shared via native OS Share Sheet.');
        return;
      } catch {
        // Fallback when user cancels share dialog
      }
    }
    setStatusMsg(`Share link ready: ${shareUrl}`);
  };

  return (
    <Card title={t('extensions.heading')}>
      <div className="space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--color-border-subtle,#334155)] px-3 py-2">
          <span>
            Media Pipeline: {mediaInfo.protocol.toUpperCase()} · PiP {mediaInfo.supportsPip ? 'Ready' : 'Off'} · Lock
            Controls {mediaInfo.supportsLockScreenControls ? 'Ready' : 'Off'}
          </span>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={handleGenerateQr}>
              {t('extensions.generateQr')}
            </Button>
            <Button variant="secondary" onClick={() => void handleShareSheet()}>
              Share Sheet
            </Button>
            {onCheckDesktopUpdate && (
              <Button
                variant="secondary"
                onClick={() => void onCheckDesktopUpdate().then((msg) => setStatusMsg(msg))}
              >
                {t('extensions.checkUpdate')}
              </Button>
            )}
          </div>
        </div>

        {qrSvg && (
          <div className="flex items-center gap-3 rounded border border-[var(--color-border-subtle,#334155)] p-2">
            <div aria-label="Generated invite QR code" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            <span className="opacity-80">Scannable deep-link QR rendered 100% locally without third-party APIs.</span>
          </div>
        )}

        {user ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={() => void handleNearbySearch()}>
                {t('extensions.nearbySearch')}
              </Button>
              <Button variant="secondary" onClick={() => void handleExportIcs()}>
                {t('extensions.exportIcs')}
              </Button>
            </div>

            {nearbyItems.length > 0 && (
              <div className="rounded border border-[var(--color-border-subtle,#334155)] p-2">
                {nearbyItems.map((it) => (
                  <div key={it.item_id}>
                    {it.title} ({it.geo_label ?? 'Pinned'}) — {Math.round(it.distance_meters)}m away
                  </div>
                ))}
              </div>
            )}

            {icsPreview && (
              <pre className="max-h-28 overflow-auto rounded border border-[var(--color-border-subtle,#334155)] p-2 font-mono text-[11px]">
                {icsPreview}
              </pre>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={voiceNoteText}
                onChange={(e) => setVoiceNoteText(e.target.value)}
                aria-label="Voice dictation note input"
                className="min-w-[220px] flex-1 rounded border border-[var(--color-border-subtle,#334155)] bg-transparent px-2 py-1"
              />
              <Button variant="secondary" onClick={() => void handleVoiceDictate()}>
                {t('extensions.dictateVoice')}
              </Button>
            </div>
            {voiceResult && (
              <div className="opacity-80">
                STT [{voiceResult.provider}]: {voiceResult.text}
              </div>
            )}
          </div>
        ) : (
          <p className="opacity-75">
            Sign in to run PostGIS radius queries, RFC 5545 .ics export, and voice note transcription.
          </p>
        )}

        {errorMsg && <p className="text-rose-400">{errorMsg}</p>}
        {statusMsg && <p className="text-emerald-400">{statusMsg}</p>}
      </div>
    </Card>
  );
}
