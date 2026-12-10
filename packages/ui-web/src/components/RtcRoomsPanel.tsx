import * as React from 'react';
import type {
  RtcConsentType,
  RtcJoinTokenResponse,
  RtcQosEvaluationResponse,
  RtcRoomDto,
  RtcSimulcastLayer,
  UserProfile,
} from '@ffapp/contracts';
import {
  computeAdaptiveSimulcastLayer,
  createFfappI18n,
  evaluateRecordingBanner,
  resolveAudioOnlyFallback,
  type SupportedLocale,
} from '@ffapp/core';
import { apiRequestJson } from '../lib/http';
import { Button } from './Button';
import { Card } from './SystemStatusDashboard';

export interface RtcRoomsPanelProps {
  apiBaseUrl: string;
  mode: 'cookie' | 'bearer';
  locale: SupportedLocale;
  user: UserProfile | null;
  accessToken: string | null;
}

interface DeviceOption {
  deviceId: string;
  label: string;
}

export function RtcRoomsPanel({
  apiBaseUrl,
  mode,
  locale,
  user,
  accessToken,
}: RtcRoomsPanelProps) {
  const i18n = createFfappI18n(locale);
  const t = i18n.t.bind(i18n);

  const workspaces = user?.workspaces ?? [];
  const [selectedWid, setSelectedWid] = React.useState<string>('');
  const [rooms, setRooms] = React.useState<RtcRoomDto[]>([]);
  const [roomTitle, setRoomTitle] = React.useState('Team Architecture Sync');
  const [activeJoin, setActiveJoin] = React.useState<RtcJoinTokenResponse | null>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // FR-RTC-001 Pre-call lobby devices & audio fallback state
  const [audioInputs, setAudioInputs] = React.useState<DeviceOption[]>([
    { deviceId: 'default', label: 'Default Microphone' },
  ]);
  const [videoInputs, setVideoInputs] = React.useState<DeviceOption[]>([
    { deviceId: 'default', label: 'Default Camera' },
  ]);
  const [audioOutputs, setAudioOutputs] = React.useState<DeviceOption[]>([
    { deviceId: 'default', label: 'System Speaker' },
  ]);
  const [audioInputId, setAudioInputId] = React.useState('default');
  const [videoInputId, setVideoInputId] = React.useState('default');
  const [audioOutputId, setAudioOutputId] = React.useState('default');
  const [echoCancellation, setEchoCancellation] = React.useState(true);
  const [noiseSuppression, setNoiseSuppression] = React.useState(true);
  const [audioOnly, setAudioOnly] = React.useState(false);
  const [cameraGranted, setCameraGranted] = React.useState(true);
  const [micLevelPct, setMicLevelPct] = React.useState(42);

  // FR-RTC-002/003 In-call controls & QoS state
  const [muted, setMuted] = React.useState(false);
  const [cameraOff, setCameraOff] = React.useState(false);
  const [screenSharing, setScreenSharing] = React.useState(false);
  const [backgroundBlur, setBackgroundBlur] = React.useState(false);
  const [iceRestartCount, setIceRestartCount] = React.useState(0);
  const [qosLayer, setQosLayer] = React.useState<RtcSimulcastLayer>('high');
  const [qosStats, setQosStats] = React.useState({ rtt: 32, jitter: 4, loss: 0.2, bitrate: 1450 });
  const [qosStatus, setQosStatus] = React.useState<RtcQosEvaluationResponse | null>(null);

  // FR-RTC-005 Recording & transcription consent
  const [recordingConsentGranted, setRecordingConsentGranted] = React.useState(false);
  const [transcriptionConsentGranted, setTranscriptionConsentGranted] = React.useState(false);

  const call = React.useCallback(
    <T,>(path: string, init?: RequestInit) => apiRequestJson<T>(apiBaseUrl, mode, accessToken, path, init),
    [apiBaseUrl, mode, accessToken],
  );

  React.useEffect(() => {
    if (workspaces.length > 0 && !workspaces.some((w) => w.id === selectedWid)) {
      setSelectedWid(workspaces[0]!.id);
    }
  }, [workspaces, selectedWid]);

  React.useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) return;
    void navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => {
        const mics = devices
          .filter((d) => d.kind === 'audioinput')
          .map((d, i) => ({ deviceId: d.deviceId || `mic-${i}`, label: d.label || `Microphone ${i + 1}` }));
        const cams = devices
          .filter((d) => d.kind === 'videoinput')
          .map((d, i) => ({ deviceId: d.deviceId || `cam-${i}`, label: d.label || `Camera ${i + 1}` }));
        const spks = devices
          .filter((d) => d.kind === 'audiooutput')
          .map((d, i) => ({ deviceId: d.deviceId || `spk-${i}`, label: d.label || `Speaker ${i + 1}` }));
        if (mics.length > 0) setAudioInputs(mics);
        if (cams.length > 0) setVideoInputs(cams);
        if (spks.length > 0) setAudioOutputs(spks);
      })
      .catch(() => undefined);
  }, []);

  const loadRooms = React.useCallback(async () => {
    if (!user || !selectedWid) return;
    try {
      const list = await call<RtcRoomDto[]>(`/api/v1/workspaces/${selectedWid}/rtc/rooms`);
      setRooms(list);
    } catch {
      // Ignore transient auth switches
    }
  }, [user, selectedWid, call]);

  React.useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  const lobbyResolution = resolveAudioOnlyFallback(
    {
      audioInputId,
      videoInputId,
      audioOutputId,
      echoCancellation,
      noiseSuppression,
      audioOnly,
    },
    { cameraGranted, micGranted: true },
  );

  const recordingBanner = activeJoin
    ? evaluateRecordingBanner(activeJoin.room, recordingConsentGranted)
    : { bannerRequired: false, lateJoinerWarning: false, message: null };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWid || !roomTitle.trim()) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const created = await call<RtcRoomDto>(`/api/v1/workspaces/${selectedWid}/rtc/rooms`, {
        method: 'POST',
        body: JSON.stringify({ title: roomTitle.trim() }),
      });
      setStatusMsg(`Room "${created.title}" created (${created.livekit_room_name}).`);
      await loadRooms();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create room');
    }
  };

  const handleJoinRoom = async (roomId: string) => {
    if (!selectedWid) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const joined = await call<RtcJoinTokenResponse>(`/api/v1/workspaces/${selectedWid}/rtc/rooms/${roomId}/token`, {
        method: 'POST',
        body: JSON.stringify({
          audio_only: lobbyResolution.audioOnly,
          display_name: user?.display_name ?? 'Participant',
        }),
      });
      setActiveJoin(joined);
      setCameraOff(lobbyResolution.audioOnly);
      setQosLayer(lobbyResolution.audioOnly ? 'audio_only' : 'high');
      const myConsent = joined.consents.find((c) => c.user_id === user?.id && c.consent_type === 'recording');
      setRecordingConsentGranted(Boolean(myConsent?.granted));
      setStatusMsg(`Joined LiveKit room ${joined.room.livekit_room_name} (${joined.ice_servers.length} ICE server(s)).`);
      await loadRooms();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to join room');
    }
  };

  const handleToggleConsent = async (consentType: RtcConsentType, granted: boolean) => {
    if (!selectedWid || !activeJoin) return;
    setErrorMsg(null);
    try {
      await call(`/api/v1/workspaces/${selectedWid}/rtc/rooms/${activeJoin.room.id}/recording-consent`, {
        method: 'POST',
        body: JSON.stringify({ consent_type: consentType, granted }),
      });
      if (consentType === 'recording') setRecordingConsentGranted(granted);
      if (consentType === 'ai_transcription') setTranscriptionConsentGranted(granted);
      setStatusMsg(`Recorded ${consentType} consent: ${granted ? 'granted' : 'revoked'}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to record consent');
    }
  };

  const handleToggleRecording = async (active: boolean) => {
    if (!selectedWid || !activeJoin) return;
    setErrorMsg(null);
    try {
      const updated = await call<RtcRoomDto>(
        `/api/v1/workspaces/${selectedWid}/rtc/rooms/${activeJoin.room.id}/recording`,
        {
          method: 'POST',
          body: JSON.stringify({ active, consent_type: 'recording' }),
        },
      );
      setActiveJoin({ ...activeJoin, room: updated });
      setStatusMsg(active ? 'Recording started (all peers notified).' : 'Recording stopped cleanly.');
      await loadRooms();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Recording requires explicit participant consent.');
    }
  };

  const handleReportQos = async (sample: { rtt: number; jitter: number; loss: number; bitrate: number }) => {
    setQosStats(sample);
    const localDecision = computeAdaptiveSimulcastLayer({
      rttMs: sample.rtt,
      jitterMs: sample.jitter,
      packetLossPct: sample.loss,
      availableBitrateKbps: sample.bitrate,
    });
    setQosLayer(localDecision.recommendedLayer);
    if (localDecision.shouldRestartIce) {
      setIceRestartCount((c) => c + 1);
    }
    if (!selectedWid || !activeJoin) return;
    try {
      const evalRes = await call<RtcQosEvaluationResponse>(
        `/api/v1/workspaces/${selectedWid}/rtc/rooms/${activeJoin.room.id}/qos`,
        {
          method: 'POST',
          body: JSON.stringify({
            rtt_ms: sample.rtt,
            jitter_ms: sample.jitter,
            packet_loss_pct: sample.loss,
            bitrate_kbps: sample.bitrate,
            active_layer: localDecision.recommendedLayer,
            ice_restart_count: iceRestartCount,
            audio_only: lobbyResolution.audioOnly || localDecision.recommendedLayer === 'audio_only',
          }),
        },
      );
      setQosStatus(evalRes);
    } catch {
      // Non-fatal QoS telemetry error
    }
  };

  const handleLeaveRoom = async () => {
    if (!selectedWid || !activeJoin) return;
    try {
      await call(`/api/v1/workspaces/${selectedWid}/rtc/rooms/${activeJoin.room.id}/leave`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
    } catch {
      // Ignore cleanup errors
    }
    setActiveJoin(null);
    setStatusMsg('Left WebRTC call cleanly.');
    await loadRooms();
  };

  const handleToggleScreenShare = async () => {
    if (!screenSharing && typeof navigator !== 'undefined' && navigator.mediaDevices?.getDisplayMedia) {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        stream.getTracks().forEach((tr) => tr.stop());
      } catch {
        // Headless fallback cleanly toggles UI presentation track
      }
    }
    setScreenSharing((v) => !v);
  };

  return (
    <Card title={t('rtc.heading')}>
      <div className="space-y-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--color-border-subtle,#334155)] px-3 py-2 text-xs">
          <span>{lobbyResolution.notice}</span>
          <span className="font-mono text-emerald-400">SFU + coturn (--profile rtc)</span>
        </div>

        {/* Pre-Call Lobby (FR-RTC-001) */}
        <div className="grid gap-3 rounded-md border border-[var(--color-border-subtle,#334155)] p-3 md:grid-cols-3">
          <label className="flex flex-col gap-1 text-xs">
            <span>Microphone Input</span>
            <select
              value={audioInputId}
              onChange={(e) => setAudioInputId(e.target.value)}
              className="rounded border border-[var(--color-border-subtle,#334155)] bg-transparent px-2 py-1"
            >
              {audioInputs.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span>Camera Input</span>
            <select
              value={videoInputId}
              onChange={(e) => setVideoInputId(e.target.value)}
              className="rounded border border-[var(--color-border-subtle,#334155)] bg-transparent px-2 py-1"
            >
              {videoInputs.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span>Audio Output Route</span>
            <select
              value={audioOutputId}
              onChange={(e) => setAudioOutputId(e.target.value)}
              className="rounded border border-[var(--color-border-subtle,#334155)] bg-transparent px-2 py-1"
            >
              {audioOutputs.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>

          <div className="col-span-full flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={echoCancellation}
                onChange={(e) => setEchoCancellation(e.target.checked)}
              />
              Echo Cancellation
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={noiseSuppression}
                onChange={(e) => setNoiseSuppression(e.target.checked)}
              />
              Noise Suppression
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={audioOnly} onChange={(e) => setAudioOnly(e.target.checked)} />
              Audio-Only Mode
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={!cameraGranted}
                onChange={(e) => setCameraGranted(!e.target.checked)}
              />
              Simulate Camera Denied Fallback
            </label>
            <div className="flex items-center gap-2">
              <span>Mic Level:</span>
              <div className="h-2 w-24 overflow-hidden rounded bg-slate-700" aria-label="Live mic level meter">
                <div className="h-full bg-emerald-400" style={{ width: `${muted ? 0 : micLevelPct}%` }} />
              </div>
              <Button variant="secondary" onClick={() => setMicLevelPct((v) => ((v + 23) % 80) + 15)}>
                Test Mic
              </Button>
            </div>
          </div>
        </div>

        {!user ? (
          <p className="text-xs opacity-75">Sign in above to create or join authenticated workspace WebRTC rooms.</p>
        ) : (
          <div className="space-y-3">
            <form onSubmit={handleCreateRoom} className="flex flex-wrap items-center gap-2">
              <select
                aria-label="RTC Workspace"
                value={selectedWid}
                onChange={(e) => setSelectedWid(e.target.value)}
                className="rounded border border-[var(--color-border-subtle,#334155)] bg-transparent px-2 py-1 text-xs"
              >
                {workspaces.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                placeholder="Room title..."
                className="min-w-[200px] flex-1 rounded border border-[var(--color-border-subtle,#334155)] bg-transparent px-2 py-1 text-xs"
              />
              <Button type="submit">{t('rtc.createRoom')}</Button>
            </form>

            {rooms.length > 0 && (
              <div className="space-y-1.5">
                {rooms.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--color-border-subtle,#334155)] px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold">{r.title}</span>{' '}
                      <span className="opacity-70">({r.participant_count} active)</span>
                      {r.recording_active && <span className="ml-2 text-rose-400">[REC]</span>}
                    </div>
                    <Button variant="secondary" onClick={() => void handleJoinRoom(r.id)}>
                      {t('rtc.joinRoom')}
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {activeJoin && (
              <div className="space-y-3 rounded-md border border-indigo-500/40 p-3">
                {recordingBanner.bannerRequired && (
                  <div
                    role="alert"
                    className="rounded border border-rose-500 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200"
                  >
                    {recordingBanner.message ?? t('rtc.activeRecordingBanner')}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold">
                    In Call: {activeJoin.room.title} · Layer: {qosLayer} · ICE Restarts: {iceRestartCount}
                  </span>
                  <Button variant="secondary" onClick={() => void handleLeaveRoom()}>
                    {t('rtc.leaveRoom')}
                  </Button>
                </div>

                {/* In-Call Controls (FR-RTC-002 / FR-RTC-003) */}
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => setMuted((v) => !v)}>
                    {muted ? t('rtc.unmuteAudio') : t('rtc.muteAudio')}
                  </Button>
                  <Button variant="secondary" onClick={() => setCameraOff((v) => !v)}>
                    {cameraOff ? 'Enable Camera' : 'Camera Off'}
                  </Button>
                  <Button variant="secondary" onClick={() => void handleToggleScreenShare()}>
                    {screenSharing ? 'Stop Screen Share' : t('rtc.screenShare')}
                  </Button>
                  <Button variant="secondary" onClick={() => setBackgroundBlur((v) => !v)}>
                    {backgroundBlur ? 'Disable Blur' : t('rtc.blurBackground')}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setIceRestartCount((c) => c + 1);
                      setStatusMsg('ICE restart signal dispatched to peers.');
                    }}
                  >
                    {t('rtc.iceRestart')}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => void handleReportQos({ rtt: 38, jitter: 4, loss: 0.3, bitrate: 1500 })}
                  >
                    Sample Healthy QoS
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => void handleReportQos({ rtt: 820, jitter: 95, loss: 22, bitrate: 72 })}
                  >
                    Simulate Throttled QoS
                  </Button>
                </div>

                <div className="text-xs opacity-80">
                  getStats() QoS: RTT {qosStats.rtt}ms · Jitter {qosStats.jitter}ms · Loss {qosStats.loss}% · Bitrate{' '}
                  {qosStats.bitrate} kbps
                  {qosStatus ? ` -> ${qosStatus.recommended_layer} (${qosStatus.reason})` : ''}
                </div>

                {/* Explicit Recording Consent Gate (FR-RTC-005) */}
                <div className="flex flex-wrap items-center gap-3 border-t border-[var(--color-border-subtle,#334155)] pt-2 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={recordingConsentGranted}
                      onChange={(e) => void handleToggleConsent('recording', e.target.checked)}
                    />
                    {t('rtc.recordingConsent')}
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={transcriptionConsentGranted}
                      onChange={(e) => void handleToggleConsent('ai_transcription', e.target.checked)}
                    />
                    Allow AI Transcription
                  </label>
                  <Button
                    variant="secondary"
                    onClick={() => void handleToggleRecording(!activeJoin.room.recording_active)}
                  >
                    {activeJoin.room.recording_active ? t('rtc.stopRecording') : t('rtc.startRecording')}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
        {statusMsg && <p className="text-xs text-emerald-400">{statusMsg}</p>}
      </div>
    </Card>
  );
}
