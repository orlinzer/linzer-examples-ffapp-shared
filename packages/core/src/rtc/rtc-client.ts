import type { RtcRoomDto, RtcSimulcastLayer } from '@ffapp/contracts';

export interface RtcLobbyPreferences {
  audioInputId: string;
  videoInputId: string;
  audioOutputId: string;
  echoCancellation: boolean;
  noiseSuppression: boolean;
  audioOnly: boolean;
}

export interface RtcPermissionProbe {
  cameraGranted: boolean;
  micGranted: boolean;
}

export interface ResolvedRtcLobbyState {
  audioOnly: boolean;
  canJoin: boolean;
  cameraFallbackActive: boolean;
  echoCancellation: boolean;
  noiseSuppression: boolean;
  audioOutputId: string;
  notice: string;
}

/**
 * Resolves pre-call audio/video lobby settings with graceful audio-only fallback
 * when camera permission is denied (FR-RTC-001).
 */
export function resolveAudioOnlyFallback(
  prefs: RtcLobbyPreferences,
  permissions: RtcPermissionProbe,
): ResolvedRtcLobbyState {
  const cameraDenied = !permissions.cameraGranted;
  const effectiveAudioOnly = prefs.audioOnly || cameraDenied;
  return {
    audioOnly: effectiveAudioOnly,
    canJoin: permissions.micGranted,
    cameraFallbackActive: cameraDenied && permissions.micGranted,
    echoCancellation: prefs.echoCancellation,
    noiseSuppression: prefs.noiseSuppression,
    audioOutputId: prefs.audioOutputId,
    notice: !permissions.micGranted
      ? 'Microphone permission denied — enable microphone access in OS/browser settings.'
      : cameraDenied
        ? 'Camera unavailable — joined cleanly with audio-only fallback.'
        : effectiveAudioOnly
          ? 'Joined in bandwidth-saving audio-only mode.'
          : 'Camera and microphone ready for HD simulcast call.',
  };
}

export interface RtcNetworkSampleInput {
  rttMs: number;
  jitterMs: number;
  packetLossPct: number;
  availableBitrateKbps?: number;
}

export interface RtcSimulcastDecision {
  recommendedLayer: RtcSimulcastLayer;
  degraded: boolean;
  shouldRestartIce: boolean;
  reason: string;
}

/**
 * Evaluates WebRTC getStats() QoS telemetry to select an adaptive simulcast layer
 * and determine whether ICE restart recovery is needed (FR-RTC-003, NFR-PERF-004).
 */
export function computeAdaptiveSimulcastLayer(sample: RtcNetworkSampleInput): RtcSimulcastDecision {
  const bitrate = sample.availableBitrateKbps ?? 1500;
  if (sample.packetLossPct >= 15 || sample.rttMs >= 600 || sample.jitterMs >= 90 || bitrate < 96) {
    return {
      recommendedLayer: 'audio_only',
      degraded: true,
      shouldRestartIce: sample.packetLossPct >= 20 || sample.rttMs >= 750,
      reason: 'Severe packet loss or latency detected; stepping down to audio_only.',
    };
  }
  if (sample.packetLossPct >= 6 || sample.rttMs >= 300 || sample.jitterMs >= 45 || bitrate < 350) {
    return {
      recommendedLayer: 'low',
      degraded: true,
      shouldRestartIce: false,
      reason: 'Constrained bandwidth; switching simulcast stream to low layer.',
    };
  }
  if (sample.packetLossPct >= 2 || sample.rttMs >= 160 || sample.jitterMs >= 25 || bitrate < 850) {
    return {
      recommendedLayer: 'medium',
      degraded: true,
      shouldRestartIce: false,
      reason: 'Moderate network variance; adapting simulcast stream to medium layer.',
    };
  }
  return {
    recommendedLayer: 'high',
    degraded: false,
    shouldRestartIce: false,
    reason: 'Healthy network conditions; full HD simulcast enabled.',
  };
}

export interface RecordingBannerEvaluation {
  bannerRequired: boolean;
  lateJoinerWarning: boolean;
  message: string | null;
}

/**
 * Computes mandatory persistent active-recording indicator state for live participants
 * and late joiners (FR-RTC-005).
 */
export function evaluateRecordingBanner(
  room: Pick<RtcRoomDto, 'recording_active' | 'transcription_active'>,
  hasConsented: boolean,
): RecordingBannerEvaluation {
  const active = room.recording_active || room.transcription_active;
  if (!active) {
    return {
      bannerRequired: false,
      lateJoinerWarning: false,
      message: null,
    };
  }
  const lateJoinerWarning = !hasConsented;
  const label =
    room.recording_active && room.transcription_active
      ? 'Recording and AI transcription are active in this call.'
      : room.transcription_active
        ? 'AI transcription is active in this call.'
        : 'Call recording is active in this room.';
  return {
    bannerRequired: true,
    lateJoinerWarning,
    message: lateJoinerWarning ? `${label} Acknowledge consent or leave this room.` : label,
  };
}

/**
 * Computes truncated exponential backoff (with deterministic floor) for ICE restart attempts.
 */
export function computeIceRestartBackoffMs(attempt: number): number {
  const safeAttempt = Math.max(0, Math.min(attempt, 6));
  return Math.min(30_000, 500 * Math.pow(2, safeAttempt));
}
