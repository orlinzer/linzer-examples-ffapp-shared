const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const JWT_RE = /eyJ[a-zA-Z0-9_-]{6,}\.[a-zA-Z0-9_-]{6,}\.[a-zA-Z0-9_-]{6,}/g;
const API_KEY_RE = /lzh_(?:live|test)_[a-zA-Z0-9_-]{8,}/g;
const PHONE_RE = /\+\d{7,15}/g;

const SENSITIVE_FIELD_NAMES = new Set([
  'password',
  'new_password',
  'secret',
  'token',
  'access_token',
  'refresh_token',
  'authorization',
  'cookie',
  'api_key',
  'phone',
  'phone_e164',
  'email',
]);

/**
 * Scrubs emails, phone numbers, JWTs, and API keys from client telemetry/log strings (NFR-PRV-003).
 */
export function scrubPiiString(input: string): string {
  return input
    .replace(JWT_RE, '[REDACTED_JWT]')
    .replace(API_KEY_RE, '[REDACTED_API_KEY]')
    .replace(EMAIL_RE, '[REDACTED_EMAIL]')
    .replace(PHONE_RE, '[REDACTED_PHONE]');
}

export function scrubPiiObject<T>(value: T): T {
  if (typeof value === 'string') {
    return scrubPiiString(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => scrubPiiObject(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_FIELD_NAMES.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = scrubPiiObject(v);
      }
    }
    return out as T;
  }
  return value;
}

/**
 * Deterministic 0..100 percentage rollout evaluator shared across clients & backend (ARC-016).
 */
export function evaluateRolloutFlag(key: string, enabled: boolean, rolloutPct: number, subjectId: string): boolean {
  if (!enabled || rolloutPct <= 0) return false;
  if (rolloutPct >= 100) return true;
  const seed = `${key}:${subjectId}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bucket = (hash >>> 0) % 100;
  return bucket < rolloutPct;
}

/**
 * Semver comparison supporting the FR-SUP-006 minimum-version force-update gate.
 */
export function isSemverAtLeast(current: string, minimum: string): boolean {
  const parse = (v: string): [number, number, number] | null => {
    const m = /^(\d+)\.(\d+)\.(\d+)/.exec(v.trim());
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  };
  const a = parse(current);
  const b = parse(minimum);
  if (!a || !b) return true;
  for (let i = 0; i < 3; i += 1) {
    if (a[i]! > b[i]!) return true;
    if (a[i]! < b[i]!) return false;
  }
  return true;
}
