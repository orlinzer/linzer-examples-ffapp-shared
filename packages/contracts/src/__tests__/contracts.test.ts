import { describe, expect, it } from 'vitest';
import {
  AuthTokenResponseSchema,
  ConsentStateSchema,
  GdprExportJobSchema,
  LoginRequestSchema,
  ProblemDetailsSchema,
  RbacCheckResponseSchema,
  RegisterRequestSchema,
  SystemMetaResponseSchema,
  createProblemDetails,
} from '../index';

describe('@ffapp/contracts', () => {
  it('validates RFC 9457 problem details envelopes', () => {
    const pd = createProblemDetails({
      type: 'https://linzerhub.local/errors/validation-failed',
      title: 'Validation Failed',
      status: 422,
      detail: 'Email is invalid.',
      error_code: 'VALIDATION_ERROR',
      trace_id: 'trace-1234',
      field_errors: [{ field: 'email', message: 'Invalid format' }],
    });
    expect(ProblemDetailsSchema.parse(pd)).toEqual(pd);
  });

  it('rejects non-true essential consent', () => {
    expect(() =>
      ConsentStateSchema.parse({
        essential: false,
        analytics: false,
        replay: false,
        advertising: false,
      }),
    ).toThrow();
  });

  it('validates system meta payload structure', () => {
    const meta = SystemMetaResponseSchema.parse({
      product: 'Linzer Hub',
      service: 'linzer-examples-ffapp-bl',
      version: '0.1.0',
      stage: 'stage-1',
      environment: 'test',
      architecture: {
        gateway: 'linzer-examples-ffapp-gw',
        business_logic: 'linzer-examples-ffapp-bl',
        shared: 'linzer-examples-ffapp-shared',
        edge_proxy: 'nginx',
      },
      seeded_personas: 6,
      seeded_workspaces: 2,
      timestamp: new Date().toISOString(),
    });
    expect(meta.seeded_personas).toBe(6);
  });

  it('validates Stage 2 auth, RBAC, and GDPR export schemas', () => {
    const reg = RegisterRequestSchema.parse({
      email: 'alice@linzerhub.local',
      password: 'Password123!',
      display_name: 'Alice',
      redirect_to: '/w/linzer-public-showcase',
    });
    expect(reg.email).toBe('alice@linzerhub.local');

    expect(() => LoginRequestSchema.parse({ email: 'not-email', password: 'pw' })).toThrow();

    const tokenRes = AuthTokenResponseSchema.parse({
      access_token: 'header.payload.sig',
      expires_in: 900,
      user: {
        id: '00000000-0000-7000-8000-000000000001',
        email: 'free@linzerhub.local',
        email_verified: true,
        phone_e164: null,
        display_name: 'Free Owner Persona',
        locale: 'en',
        timezone: 'UTC',
        regional_prefs: { unit_system: 'metric', clock: '24h', week_start: 'mon', currency: 'USD' },
        notification_prefs: { security_alerts: true, transactional: true, marketing: false },
        is_guest: false,
        is_system_admin: false,
        mfa_enabled: false,
        passkey_count: 0,
        workspaces: [],
        created_at: new Date().toISOString(),
      },
    });
    expect(tokenRes.expires_in).toBe(900);

    const exportJob = GdprExportJobSchema.parse({
      id: '00000000-0000-7000-8000-000000000999',
      status: 'completed',
      progress_pct: 100,
      object_key: 'exports/u1/export.json',
      json_payload: { email: 'free@linzerhub.local' },
      csv_payload: 'section,key,value',
      created_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    });
    expect(exportJob.progress_pct).toBe(100);

    expect(RbacCheckResponseSchema.parse({ allowed: false, role: 'viewer', action: 'workspace:manage' }).allowed).toBe(
      false,
    );
  });
});
