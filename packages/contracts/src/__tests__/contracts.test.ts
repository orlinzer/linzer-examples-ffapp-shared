import { describe, expect, it } from 'vitest';
import {
  ConsentStateSchema,
  ProblemDetailsSchema,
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
});
