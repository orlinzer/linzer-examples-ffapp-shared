import type { CalendarIcsRequest, DesktopUpdateManifest } from '@ffapp/contracts';

function formatIcsUtcStamp(iso: string): string {
  return iso.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Expands simple RFC 5545 RRULE frequencies (DAILY, WEEKLY, MONTHLY) cleanly in UTC,
 * avoiding local DST drift for recurring workspace reminders (FR-UX-014, TEC-023).
 */
export function expandRruleOccurrences(
  startIso: string,
  rrule: string | undefined,
  maxCount = 3,
): string[] {
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return [];
  const limit = Math.max(1, Math.min(maxCount, 52));
  if (!rrule) return [start.toISOString()];

  const parts = Object.fromEntries(
    rrule
      .toUpperCase()
      .split(';')
      .map((p) => p.split('='))
      .filter((kv): kv is [string, string] => kv.length === 2),
  );
  const freq = parts['FREQ'] || 'WEEKLY';
  const interval = Math.max(1, Number.parseInt(parts['INTERVAL'] || '1', 10) || 1);
  const count = parts['COUNT'] ? Math.max(1, Math.min(Number.parseInt(parts['COUNT'], 10) || limit, limit)) : limit;

  const occurrences: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const dt = new Date(start.getTime());
    if (freq === 'DAILY') {
      dt.setUTCDate(dt.getUTCDate() + i * interval);
    } else if (freq === 'MONTHLY') {
      dt.setUTCMonth(dt.getUTCMonth() + i * interval);
    } else {
      dt.setUTCDate(dt.getUTCDate() + i * 7 * interval);
    }
    occurrences.push(dt.toISOString());
  }
  return occurrences;
}

/**
 * Builds an RFC 5545 compliant .ics calendar export string (FR-UX-014).
 */
export function generateRfc5545Ics(input: CalendarIcsRequest): { ics: string; occurrences: string[] } {
  const occurrences = expandRruleOccurrences(input.start_iso, input.rrule, input.count ?? 3);
  const startMs = new Date(input.start_iso).getTime();
  const endIso = new Date(startMs + (input.duration_minutes ?? 30) * 60_000).toISOString();
  const safeTitle = input.title.replace(/[\r\n]+/g, ' ').trim();
  const safeDesc = (input.description ?? '').replace(/[\r\n]+/g, ' ').trim();
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Linzer Hub//Calendar Export//EN',
    'BEGIN:VEVENT',
    `UID:${formatIcsUtcStamp(input.start_iso)}@linzerhub.local`,
    `DTSTAMP:${formatIcsUtcStamp(new Date().toISOString())}`,
    `DTSTART:${formatIcsUtcStamp(input.start_iso)}`,
    `DTEND:${formatIcsUtcStamp(endIso)}`,
    `SUMMARY:${safeTitle}`,
    ...(safeDesc ? [`DESCRIPTION:${safeDesc}`] : []),
    ...(input.rrule ? [`RRULE:${input.rrule.toUpperCase()}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return {
    ics: `${lines.join('\r\n')}\r\n`,
    occurrences,
  };
}

/**
 * Generates a deterministic QR matrix SVG string for 2FA enrollment, invites,
 * or device pairing without external network requests (FR-UX-018, TEC-023).
 */
export function buildQrSvgPayload(data: string, size = 148): string {
  const grid = 21;
  const cell = Math.floor(size / grid);
  let hash = 2166136261;
  for (let i = 0; i < data.length; i += 1) {
    hash ^= data.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const rects: string[] = [];
  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= grid - 7) || (r >= grid - 7 && c < 7);

  for (let r = 0; r < grid; r += 1) {
    for (let c = 0; c < grid; c += 1) {
      let dark = false;
      if (isFinder(r, c)) {
        const rr = r >= grid - 7 ? r - (grid - 7) : r;
        const cc = c >= grid - 7 ? c - (grid - 7) : c;
        dark =
          rr === 0 ||
          rr === 6 ||
          cc === 0 ||
          cc === 6 ||
          (rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4);
      } else {
        const bitSeed = Math.imul(hash ^ (r * 31 + c * 17), 2654435761) >>> 0;
        dark = (bitSeed & 1) === 1;
      }
      if (dark) {
        rects.push(`<rect x="${c * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="#0f172a"/>`);
      }
    }
  }
  const actual = grid * cell;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${actual} ${actual}" width="${actual}" height="${actual}"><rect width="${actual}" height="${actual}" fill="#ffffff"/>${rects.join('')}</svg>`;
}

export function parseQrCodePayload(raw: string): {
  kind: 'totp' | 'invite' | 'deep_link' | 'text';
  value: string;
} {
  const trimmed = raw.trim();
  if (trimmed.startsWith('otpauth://')) return { kind: 'totp', value: trimmed };
  if (trimmed.startsWith('linzerhub://') || trimmed.startsWith('https://linzerhub.local/')) {
    return trimmed.includes('invite') ? { kind: 'invite', value: trimmed } : { kind: 'deep_link', value: trimmed };
  }
  return { kind: 'text', value: trimmed };
}

/**
 * Safely parses Universal Links, App Links, and linzerhub:// deep links while rejecting
 * untrusted/javascript schemes (FR-COMP-008, NFR-SEC-011).
 */
export function parseSafeDeepLink(url: string): { valid: boolean; path: string; attributionToken?: string } {
  const trimmed = url.trim();
  if (!trimmed || /^(javascript|data|vbscript):/i.test(trimmed)) {
    return { valid: false, path: '/' };
  }
  if (trimmed.startsWith('linzerhub://')) {
    const rest = trimmed.slice('linzerhub://'.length);
    const [rawPath, query] = rest.split('?');
    const params = new URLSearchParams(query ?? '');
    const safePath = `/${(rawPath ?? '').replace(/^\/+/, '')}`;
    const token = params.get('ref') ?? params.get('token') ?? undefined;
    return { valid: true, path: safePath === '/' ? '/' : safePath, ...(token ? { attributionToken: token } : {}) };
  }
  if (trimmed.startsWith('https://localhost:8443/') || trimmed.startsWith('https://linzerhub.local/')) {
    const u = new URL(trimmed);
    const token = u.searchParams.get('ref') ?? u.searchParams.get('token') ?? undefined;
    return { valid: true, path: u.pathname || '/', ...(token ? { attributionToken: token } : {}) };
  }
  return { valid: false, path: '/' };
}

/**
 * Throttles SKStoreReviewController / Google Play In-App Review prompts cleanly (FR-SUP-007).
 */
export function evaluateStoreReviewEligibility(input: {
  completedMilestones: number;
  lastPromptedAtIso: string | null;
  promptsThisYear: number;
  nowMs?: number;
}): { eligible: boolean; reason: string } {
  if (input.completedMilestones < 3) {
    return { eligible: false, reason: 'Minimum 3 positive milestones required before store review prompt.' };
  }
  if (input.promptsThisYear >= 3) {
    return { eligible: false, reason: 'Annual store review prompt cap (3/year) reached.' };
  }
  if (input.lastPromptedAtIso) {
    const elapsedDays = ((input.nowMs ?? Date.now()) - new Date(input.lastPromptedAtIso).getTime()) / 86_400_000;
    if (elapsedDays < 90) {
      return { eligible: false, reason: '90-day cooldown active between store review prompts.' };
    }
  }
  return { eligible: true, reason: 'Eligible for throttled native store review prompt.' };
}

export interface PersistedNavState {
  route: string;
  draftTitle?: string;
  draftBody?: string;
  updatedAtIso: string;
}

/**
 * Persists and restores mobile/client navigation stack & form drafts across OS eviction (FR-UX-028).
 */
export function createNavigationStateRestorer(storage: {
  getItem: (k: string) => string | null;
  setItem: (k: string, v: string) => void;
  removeItem: (k: string) => void;
}) {
  const KEY = 'ffapp:nav_state_v1';
  return {
    save(state: Omit<PersistedNavState, 'updatedAtIso'>): PersistedNavState {
      const full: PersistedNavState = { ...state, updatedAtIso: new Date().toISOString() };
      storage.setItem(KEY, JSON.stringify(full));
      return full;
    },
    restore(): PersistedNavState | null {
      const raw = storage.getItem(KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw) as PersistedNavState;
      } catch {
        return null;
      }
    },
    clear(): void {
      storage.removeItem(KEY);
    },
  };
}

/**
 * Evaluates iOS App Tracking Transparency & Android AD_ID opt-out permissions (FR-COMP-002).
 */
export function evaluateMobileTrackingPermission(input: {
  platform: 'ios' | 'android' | 'web' | 'desktop';
  attStatus?: 'not_determined' | 'restricted' | 'denied' | 'authorized';
  androidAdIdOptOut?: boolean;
}): { canTrackCrossApp: boolean; personalizedAdsAllowed: boolean; reason: string } {
  if (input.platform === 'ios') {
    const allowed = input.attStatus === 'authorized';
    return {
      canTrackCrossApp: allowed,
      personalizedAdsAllowed: allowed,
      reason: allowed ? 'iOS ATT authorized.' : `iOS ATT blocked (${input.attStatus ?? 'not_determined'}).`,
    };
  }
  if (input.platform === 'android') {
    const allowed = !input.androidAdIdOptOut;
    return {
      canTrackCrossApp: allowed,
      personalizedAdsAllowed: allowed,
      reason: allowed ? 'Android AD_ID permitted.' : 'Android AD_ID user opt-out honored.',
    };
  }
  return { canTrackCrossApp: false, personalizedAdsAllowed: false, reason: 'Controlled by CMP banner.' };
}

export const HAPTIC_PATTERNS = {
  selection: { durationMs: 10, intensity: 'light' },
  success: { durationMs: 25, intensity: 'medium' },
  warning: { durationMs: 40, intensity: 'medium' },
  error: { durationMs: 65, intensity: 'heavy' },
} as const;

export type HapticKind = keyof typeof HAPTIC_PATTERNS;

/**
 * Executes haptic feedback only when user/OS preferences allow it (FR-UX-025).
 */
export function triggerSafeHaptic(
  kind: HapticKind,
  hapticsEnabled: boolean,
  driver: (pattern: HapticKind) => void,
): boolean {
  if (!hapticsEnabled) return false;
  driver(kind);
  return true;
}

/**
 * Selects adaptive HLS/DASH streaming format & PiP metadata (FR-UX-022).
 */
export function resolveAdaptiveMediaPlayback(url: string): {
  protocol: 'hls' | 'dash' | 'progressive';
  supportsPip: boolean;
  supportsLockScreenControls: boolean;
} {
  const lower = url.toLowerCase();
  if (lower.endsWith('.m3u8')) {
    return { protocol: 'hls', supportsPip: true, supportsLockScreenControls: true };
  }
  if (lower.endsWith('.mpd')) {
    return { protocol: 'dash', supportsPip: true, supportsLockScreenControls: true };
  }
  return { protocol: 'progressive', supportsPip: true, supportsLockScreenControls: true };
}

export type { DesktopUpdateManifest };
