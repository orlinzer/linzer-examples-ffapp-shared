import { describe, expect, it } from 'vitest';
import { createFfappClient, parseProblemDetails } from '../index';

describe('@ffapp/api-client', () => {
  it('parses valid RFC 9457 payloads and ignores arbitrary objects', () => {
    const valid = parseProblemDetails({
      type: 'https://linzerhub.local/errors/not-found',
      title: 'Not Found',
      status: 404,
      detail: 'Missing route',
      error_code: 'NOT_FOUND',
      trace_id: 'tr-1',
    });
    expect(valid?.error_code).toBe('NOT_FOUND');
    expect(parseProblemDetails({ foo: 'bar' })).toBeNull();
  });

  it('calls typed /api/v1/meta endpoint through custom fetch', async () => {
    const mockMeta = {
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
    };

    const client = createFfappClient({
      baseUrl: 'https://localhost:8443',
      fetch: async () =>
        new Response(JSON.stringify(mockMeta), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    });

    const { data, error } = await client.GET('/api/v1/meta');
    expect(error).toBeUndefined();
    expect(data?.product).toBe('Linzer Hub');
    expect(data?.seeded_personas).toBe(6);
  });
});
