export function readCookie(name: string): string | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const match = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

export async function apiRequestJson<T>(
  apiBaseUrl: string,
  mode: 'cookie' | 'bearer',
  bearerToken: string | null,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const base = apiBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
  const headers: Record<string, string> = {
    accept: 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (init.body !== undefined && typeof init.body === 'string' && !headers['content-type']) {
    headers['content-type'] = 'application/json';
  }
  if (mode === 'bearer' && bearerToken && !headers['authorization']) {
    headers['authorization'] = `Bearer ${bearerToken}`;
  }
  if (mode === 'cookie') {
    const csrf = readCookie('ffapp_csrf');
    const method = (init.method || 'GET').toUpperCase();
    if (csrf && method !== 'GET' && method !== 'HEAD') {
      headers['x-csrf-token'] = csrf;
    }
  }

  const res = await fetch(`${base}${path}`, {
    ...init,
    headers,
    credentials: mode === 'cookie' ? 'include' : 'omit',
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg =
      typeof data['detail'] === 'string'
        ? data['detail']
        : typeof data['message'] === 'string'
          ? data['message']
          : `HTTP ${res.status}`;
    const err = new Error(msg) as Error & { status?: number; code?: string };
    err.status = res.status;
    err.code = typeof data['error_code'] === 'string' ? data['error_code'] : undefined;
    throw err;
  }
  return data as T;
}
