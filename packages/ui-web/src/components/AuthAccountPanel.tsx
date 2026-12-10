import * as React from 'react';
import type {
  AuthTokenResponse,
  GdprExportJob,
  PasswordResetRequestResponse,
  SessionSummary,
  TotpSetupResponse,
  UserProfile,
} from '@ffapp/contracts';
import { createCrossTabSyncChannel, createFfappI18n, validateSafeRedirect, type SupportedLocale } from '@ffapp/core';
import { KeyRound, LogOut, ShieldCheck, Trash2, UserCheck, UserPlus } from 'lucide-react';
import { Button } from './Button';
import { Card, StatusPill } from './SystemStatusDashboard';
import { apiRequestJson } from '../lib/http';

export interface AuthAccountPanelProps {
  apiBaseUrl: string;
  mode: 'cookie' | 'bearer';
  locale: SupportedLocale;
  onLoadToken?: () => Promise<string | null>;
  onSaveToken?: (token: string) => Promise<void>;
  onPurgeLocalData?: () => Promise<void>;
  onAuthChanged?: (user: UserProfile | null, accessToken: string | null) => void;
  redirectTo?: string;
  footerSlot?: React.ReactNode;
}

export function AuthAccountPanel({
  apiBaseUrl,
  mode,
  locale,
  onLoadToken,
  onSaveToken,
  onPurgeLocalData,
  onAuthChanged,
  redirectTo,
  footerSlot,
}: AuthAccountPanelProps) {
  const i18n = createFfappI18n(locale);
  const t = i18n.t.bind(i18n);

  const [tab, setTab] = React.useState<'login' | 'register' | 'reset'>('login');
  const [user, setUser] = React.useState<UserProfile | null>(null);
  const [bearerToken, setBearerToken] = React.useState<string | null>(null);
  const [sessions, setSessions] = React.useState<SessionSummary[]>([]);
  const [totpSetup, setTotpSetup] = React.useState<TotpSetupResponse | null>(null);
  const [exportJob, setExportJob] = React.useState<GdprExportJob | null>(null);

  const [email, setEmail] = React.useState('pro@linzerhub.local');
  const [password, setPassword] = React.useState('Password123!');
  const [displayName, setDisplayName] = React.useState('');
  const [birthYear, setBirthYear] = React.useState('1995');
  const [regionCode, setRegionCode] = React.useState('US');
  const [totpCode, setTotpCode] = React.useState('');
  const [resetToken, setResetToken] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [verifyTotpCode, setVerifyTotpCode] = React.useState('');
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const apiFetch = React.useCallback(
    async <T,>(path: string, init: RequestInit = {}): Promise<T> =>
      apiRequestJson<T>(apiBaseUrl, mode, bearerToken, path, init),
    [apiBaseUrl, bearerToken, mode],
  );

  React.useEffect(() => {
    onAuthChanged?.(user, bearerToken);
  }, [user, bearerToken, onAuthChanged]);

  const refreshProfileAndSessions = React.useCallback(
    async (explicitToken?: string) => {
      try {
        const headers: Record<string, string> = {};
        if (explicitToken) {
          headers['authorization'] = `Bearer ${explicitToken}`;
        }
        const me = await apiFetch<UserProfile>('/api/v1/me', { headers });
        const list = await apiFetch<SessionSummary[]>('/api/v1/me/sessions', { headers });
        setUser(me);
        setSessions(Array.isArray(list) ? list : []);
      } catch {
        setUser(null);
        setSessions([]);
      }
    },
    [apiFetch],
  );

  React.useEffect(() => {
    const sync = createCrossTabSyncChannel((msg) => {
      if (msg.type === 'LOGOUT') {
        setUser(null);
        setBearerToken(null);
        setSessions([]);
        setTotpSetup(null);
        setExportJob(null);
        if (onPurgeLocalData) {
          void onPurgeLocalData();
        }
      }
    });
    return () => sync.close();
  }, [onPurgeLocalData]);

  React.useEffect(() => {
    void (async () => {
      if (mode === 'bearer' && onLoadToken) {
        const stored = await onLoadToken();
        if (stored) {
          setBearerToken(stored);
          await refreshProfileAndSessions(stored);
        }
      } else if (mode === 'cookie') {
        await refreshProfileAndSessions();
      }
    })();
  }, [mode, onLoadToken, refreshProfileAndSessions]);

  const applyAuthenticated = async (auth: AuthTokenResponse, message: string) => {
    setUser(auth.user);
    setBearerToken(auth.access_token);
    if (mode === 'bearer' && onSaveToken) {
      await onSaveToken(auth.access_token);
    }
    setNotice(message);
    setError(null);
    await refreshProfileAndSessions(mode === 'bearer' ? auth.access_token : undefined);
    if (redirectTo) {
      validateSafeRedirect(redirectTo);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const auth = await apiFetch<AuthTokenResponse>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          ...(totpCode.trim() ? { totp_code: totpCode.trim() } : {}),
          redirect_to: redirectTo ? validateSafeRedirect(redirectTo) : undefined,
          device_name: mode === 'bearer' ? 'Desktop App' : 'Web Browser',
        }),
      });
      await applyAuthenticated(auth, `Signed in as ${auth.user.email}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const auth = await apiFetch<AuthTokenResponse>('/api/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          display_name: displayName || email.split('@')[0] || 'New User',
          device_name: mode === 'bearer' ? 'Desktop App' : 'Web Browser',
          birth_year: Number.parseInt(birthYear, 10) || undefined,
          region: regionCode,
          attestation_token: 'dev-turnstile-token',
        }),
      });
      await applyAuthenticated(
        auth,
        auth.dev_verification_token
          ? `Registered! Verification email sent to Mailpit (dev token: ${auth.dev_verification_token}).`
          : `Registered! Check Mailpit to verify ${auth.user.email}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  const handleGuest = async () => {
    setBusy(true);
    setError(null);
    try {
      const auth = await apiFetch<AuthTokenResponse>('/api/v1/auth/guest', {
        method: 'POST',
        body: JSON.stringify({ display_name: 'Guest Explorer' }),
      });
      await applyAuthenticated(auth, 'Guest workspace session active. Upgrade anytime below.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Guest start failed');
    } finally {
      setBusy(false);
    }
  };

  const handleMockOidc = async () => {
    setBusy(true);
    setError(null);
    try {
      const started = await apiFetch<{ state: string; dev_code?: string; dev_code_verifier?: string }>(
        '/api/v1/auth/oauth/mock_oidc/start?redirect_to=%2F',
      );
      if (!started.dev_code || !started.dev_code_verifier) {
        throw new Error('Mock OIDC dev PKCE helper unavailable in production.');
      }
      const auth = await apiFetch<AuthTokenResponse>('/api/v1/auth/oauth/mock_oidc/callback', {
        method: 'POST',
        body: JSON.stringify({
          code: started.dev_code,
          state: started.state,
          code_verifier: started.dev_code_verifier,
          email: 'pro@linzerhub.local',
        }),
      });
      await applyAuthenticated(auth, `Signed in via Mock OIDC PKCE as ${auth.user.email}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mock OIDC failed');
    } finally {
      setBusy(false);
    }
  };

  const handleMigrateGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const auth = await apiFetch<AuthTokenResponse>('/api/v1/auth/guest/migrate', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          display_name: displayName || 'Migrated Member',
        }),
      });
      await applyAuthenticated(auth, `Guest upgraded to ${auth.user.email}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Guest migration failed');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async (everywhere = false) => {
    setBusy(true);
    setError(null);
    try {
      if (everywhere) {
        await apiFetch('/api/v1/me/sessions/all', { method: 'DELETE' });
      } else {
        await apiFetch('/api/v1/auth/logout', { method: 'POST', body: JSON.stringify({}) });
      }
      setUser(null);
      setBearerToken(null);
      setSessions([]);
      setTotpSetup(null);
      setExportJob(null);
      if (onPurgeLocalData) {
        await onPurgeLocalData();
      }
      const sync = createCrossTabSyncChannel();
      sync.broadcast({ type: 'LOGOUT' });
      sync.close();
      setNotice(everywhere ? 'Signed out everywhere & purged local cache.' : 'Signed out & purged local cache.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logout failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSetupTotp = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<TotpSetupResponse>('/api/v1/auth/mfa/totp/setup', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setTotpSetup(res);
      setNotice('TOTP secret generated. Verify a 6-digit code below to enable MFA.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'TOTP setup failed');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiFetch('/api/v1/auth/mfa/totp/verify', {
        method: 'POST',
        body: JSON.stringify({ code: verifyTotpCode.trim() }),
      });
      setNotice('TOTP two-factor authentication enabled.');
      setTotpSetup(null);
      setVerifyTotpCode('');
      await refreshProfileAndSessions(mode === 'bearer' ? bearerToken ?? undefined : undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid TOTP verification code');
    } finally {
      setBusy(false);
    }
  };

  const handleExportData = async () => {
    setBusy(true);
    setError(null);
    try {
      const job = await apiFetch<GdprExportJob>('/api/v1/me/export', { method: 'POST', body: JSON.stringify({}) });
      setExportJob(job);
      if (job.status !== 'completed') {
        const polled = await apiFetch<GdprExportJob>(`/api/v1/me/export/${job.id}`);
        setExportJob(polled);
      }
      setNotice('GDPR portability export generated (JSON + CSV).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GDPR export failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiFetch('/api/v1/me', { method: 'DELETE' });
      setUser(null);
      setBearerToken(null);
      setSessions([]);
      if (onPurgeLocalData) {
        await onPurgeLocalData();
      }
      setNotice('Account deleted and all sessions purged.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Account deletion failed');
    } finally {
      setBusy(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    paddingInline: '12px',
    paddingBlock: '8px',
    borderRadius: 'var(--ffapp-radius-md, 8px)',
    border: '1px solid var(--ffapp-border-default, #cbd5e1)',
    backgroundColor: 'var(--ffapp-bg-canvas, #f8fafc)',
    color: 'var(--ffapp-text-primary, #0f172a)',
    boxSizing: 'border-box',
  };

  return (
    <Card title={user ? `${user.display_name} — Account & Security` : 'Identity, Sessions & GDPR (Stage 2)'}>
      <div style={{ display: 'grid', gap: '14px' }}>
        {error ? (
          <p role="alert" style={{ margin: 0, color: 'var(--ffapp-status-danger, #be123c)', fontWeight: 600 }}>
            {error}
          </p>
        ) : null}
        {notice ? (
          <p role="status" style={{ margin: 0, color: 'var(--ffapp-status-success, #047857)', fontWeight: 600 }}>
            {notice}
          </p>
        ) : null}

        {!user ? (
          <>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Button variant={tab === 'login' ? 'primary' : 'secondary'} type="button" onClick={() => setTab('login')}>
                <KeyRound size={15} aria-hidden="true" />
                {t('auth.signIn')}
              </Button>
              <Button variant={tab === 'register' ? 'primary' : 'secondary'} type="button" onClick={() => setTab('register')}>
                <UserPlus size={15} aria-hidden="true" />
                {t('auth.register')}
              </Button>
              <Button variant={tab === 'reset' ? 'primary' : 'secondary'} type="button" onClick={() => setTab('reset')}>
                Reset Password
              </Button>
              <Button variant="secondary" type="button" disabled={busy} onClick={() => void handleGuest()}>
                {t('auth.guestMode')}
              </Button>
              <Button variant="secondary" type="button" disabled={busy} onClick={() => void handleMockOidc()}>
                Mock OIDC (PKCE)
              </Button>
            </div>

            {tab === 'login' ? (
              <form onSubmit={(e) => void handleLogin(e)} style={{ display: 'grid', gap: '10px' }}>
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px' }}>
                  Email
                  <input
                    style={inputStyle}
                    type="email"
                    autoComplete="username webauthn"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </label>
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px' }}>
                  Password
                  <input
                    style={inputStyle}
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </label>
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px' }}>
                  6-digit TOTP Code (if MFA enabled)
                  <input
                    style={inputStyle}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={totpCode}
                    placeholder="Optional"
                    onChange={(e) => setTotpCode(e.target.value)}
                  />
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <Button variant="primary" type="submit" disabled={busy}>
                    {t('auth.signIn')}
                  </Button>
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => {
                      setEmail('pro@linzerhub.local');
                      setPassword('Password123!');
                    }}
                  >
                    Use Seeded Pro Persona
                  </Button>
                </div>
              </form>
            ) : null}

            {tab === 'register' ? (
              <form onSubmit={(e) => void handleRegister(e)} style={{ display: 'grid', gap: '10px' }}>
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px' }}>
                  Display Name
                  <input
                    style={inputStyle}
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                  />
                </label>
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px' }}>
                  Email
                  <input style={inputStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </label>
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px' }}>
                  Password (10+ characters)
                  <input
                    style={inputStyle}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={10}
                    required
                  />
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <label style={{ display: 'grid', gap: '4px', fontSize: '13px', flex: '1 1 120px' }}>
                    Birth Year (COPPA/GDPR-K)
                    <input
                      style={inputStyle}
                      type="number"
                      min={1900}
                      max={2026}
                      value={birthYear}
                      onChange={(e) => setBirthYear(e.target.value)}
                      required
                    />
                  </label>
                  <label style={{ display: 'grid', gap: '4px', fontSize: '13px', flex: '1 1 120px' }}>
                    Jurisdiction
                    <select style={inputStyle} value={regionCode} onChange={(e) => setRegionCode(e.target.value)}>
                      <option value="US">US (COPPA 13+)</option>
                      <option value="EU">EU (GDPR-K 16+)</option>
                    </select>
                  </label>
                </div>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--ffapp-text-muted, #475569)' }}>
                  By creating an account, you acknowledge our <a href="/terms">Terms of Service</a>,{' '}
                  <a href="/privacy">Privacy Policy</a>, and <a href="/imprint">Legal Imprint</a>.
                </p>
                <Button variant="primary" type="submit" disabled={busy}>
                  {t('auth.register')}
                </Button>
              </form>
            ) : null}

            {tab === 'reset' ? (
              <div style={{ display: 'grid', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <label style={{ display: 'grid', gap: '4px', fontSize: '13px', flex: '1 1 220px' }}>
                    Account Email
                    <input style={inputStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </label>
                  <Button
                    variant="secondary"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      void (async () => {
                        setBusy(true);
                        try {
                          const r = await apiFetch<PasswordResetRequestResponse>('/api/v1/auth/password-reset/request', {
                            method: 'POST',
                            body: JSON.stringify({ email }),
                          });
                          if (r.dev_reset_token) setResetToken(r.dev_reset_token);
                          setNotice('Password reset link sent to Mailpit (dev token populated when local).');
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Reset request failed');
                        } finally {
                          setBusy(false);
                        }
                      })();
                    }}
                  >
                    Send Reset Token
                  </Button>
                </div>
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px' }}>
                  Reset Token
                  <input style={inputStyle} type="text" value={resetToken} onChange={(e) => setResetToken(e.target.value)} />
                </label>
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px' }}>
                  New Password (10+ characters)
                  <input
                    style={inputStyle}
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </label>
                <Button
                  variant="primary"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    void (async () => {
                      setBusy(true);
                      try {
                        await apiFetch('/api/v1/auth/password-reset/confirm', {
                          method: 'POST',
                          body: JSON.stringify({ token: resetToken, new_password: newPassword }),
                        });
                        setNotice('Password reset complete; existing sessions revoked.');
                        setTab('login');
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Password reset failed');
                      } finally {
                        setBusy(false);
                      }
                    })();
                  }}
                >
                  Confirm Password Reset
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <div style={{ display: 'grid', gap: '14px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <UserCheck size={16} aria-hidden="true" />
              <strong>{user.email}</strong>
              <StatusPill status={user.email_verified ? 'ok' : 'degraded'} label={user.email_verified ? 'Verified' : 'Unverified'} />
              <StatusPill status={user.mfa_enabled ? 'ok' : 'degraded'} label={user.mfa_enabled ? 'MFA On' : 'MFA Off'} />
              {user.is_guest ? <StatusPill status="degraded" label="Guest" /> : null}
              {user.is_system_admin ? <StatusPill status="ok" label="System Admin" /> : null}
            </div>

            {user.is_guest ? (
              <form
                onSubmit={(e) => void handleMigrateGuest(e)}
                style={{
                  display: 'grid',
                  gap: '8px',
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid var(--ffapp-border-default, #cbd5e1)',
                }}
              >
                <strong>Upgrade Guest Account</strong>
                <input
                  style={inputStyle}
                  placeholder="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <input
                  style={inputStyle}
                  placeholder="Display name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
                <input
                  style={inputStyle}
                  placeholder="Password (10+ characters)"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={10}
                  required
                />
                <Button variant="primary" type="submit" disabled={busy}>
                  Convert Guest to Registered User
                </Button>
              </form>
            ) : null}

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Button variant="secondary" type="button" disabled={busy} onClick={() => void handleSetupTotp()}>
                <ShieldCheck size={15} aria-hidden="true" />
                Setup TOTP MFA
              </Button>
              <Button variant="secondary" type="button" disabled={busy} onClick={() => void handleExportData()}>
                {t('auth.exportData')}
              </Button>
              <Button variant="secondary" type="button" disabled={busy} onClick={() => void handleLogout(false)}>
                <LogOut size={15} aria-hidden="true" />
                {t('auth.signOut')}
              </Button>
              <Button variant="secondary" type="button" disabled={busy} onClick={() => void handleLogout(true)}>
                {t('auth.signOutAll')}
              </Button>
              <Button variant="secondary" type="button" disabled={busy} onClick={() => void handleDeleteAccount()}>
                <Trash2 size={15} aria-hidden="true" />
                {t('auth.deleteAccount')}
              </Button>
            </div>

            {totpSetup ? (
              <form onSubmit={(e) => void handleVerifyTotp(e)} style={{ display: 'grid', gap: '8px' }}>
                <div>
                  <strong>Secret:</strong> <code>{totpSetup.secret}</code>
                </div>
                <div style={{ fontSize: '12px' }}>Recovery Codes: {totpSetup.recovery_codes.join(', ')}</div>
                <input
                  style={inputStyle}
                  placeholder="Enter 6-digit TOTP code"
                  value={verifyTotpCode}
                  onChange={(e) => setVerifyTotpCode(e.target.value)}
                  required
                />
                <Button variant="primary" type="submit" disabled={busy}>
                  Verify & Enable MFA
                </Button>
              </form>
            ) : null}

            {exportJob ? (
              <div style={{ fontSize: '12px', display: 'grid', gap: '4px' }}>
                <strong>
                  GDPR Export ({exportJob.status}, {exportJob.progress_pct}%)
                </strong>
                {exportJob.object_key ? <code>Object: {exportJob.object_key}</code> : null}
                {exportJob.csv_payload ? (
                  <pre
                    style={{
                      margin: 0,
                      padding: '8px',
                      overflowX: 'auto',
                      backgroundColor: 'var(--ffapp-bg-canvas, #f8fafc)',
                      borderRadius: '6px',
                    }}
                  >
                    {exportJob.csv_payload}
                  </pre>
                ) : null}
              </div>
            ) : null}

            <div style={{ display: 'grid', gap: '6px' }}>
              <strong>{t('auth.sessionsTitle')} ({sessions.length})</strong>
              {sessions.map((s) => (
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '13px',
                    paddingTop: '6px',
                    borderTop: '1px solid var(--ffapp-border-default, #cbd5e1)',
                  }}
                >
                  <span>
                    {s.device_name} ({s.ip_address}) {s.current ? '• Current' : ''}
                  </span>
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => {
                      void (async () => {
                        await apiFetch(`/api/v1/me/sessions/${s.id}`, { method: 'DELETE' });
                        await refreshProfileAndSessions(mode === 'bearer' ? bearerToken ?? undefined : undefined);
                      })();
                    }}
                  >
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {footerSlot}
      </div>
    </Card>
  );
}
