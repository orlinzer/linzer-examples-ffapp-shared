import type {
  HealthResponse,
  ProblemDetails,
  PublicConfigResponse,
  ReadinessResponse,
  SystemMetaResponse,
} from '@ffapp/contracts';

/**
 * OpenAPI 3.1 path map (regenerated via `openapi-typescript` from linzer-examples-ffapp-gw/openapi.json).
 */
export interface paths {
  '/healthz': {
    get: {
      responses: {
        200: { content: { 'application/json': HealthResponse } };
      };
    };
  };
  '/readyz': {
    get: {
      responses: {
        200: { content: { 'application/json': ReadinessResponse } };
        503: { content: { 'application/problem+json': ProblemDetails } };
      };
    };
  };
  '/api/v1/meta': {
    get: {
      responses: {
        200: { content: { 'application/json': SystemMetaResponse } };
        503: { content: { 'application/problem+json': ProblemDetails } };
      };
    };
  };
  '/api/v1/config': {
    get: {
      responses: {
        200: { content: { 'application/json': PublicConfigResponse } };
      };
    };
  };
}
