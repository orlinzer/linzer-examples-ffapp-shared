import { z } from 'zod';

/** Standardized RFC 9457 error codes shared across Gateway, Business Logic, and clients. */
export const ErrorCodeSchema = z.enum([
  'UNAUTHORIZED',
  'FORBIDDEN',
  'LEGAL_REACCEPTANCE_REQUIRED',
  'UPGRADE_REQUIRED',
  'NOT_FOUND',
  'PRECONDITION_FAILED',
  'CONFLICT',
  'PAYLOAD_TOO_LARGE',
  'VALIDATION_ERROR',
  'RATE_LIMITED',
  'QUOTA_EXCEEDED',
  'MAINTENANCE_MODE',
  'INTERNAL_ERROR',
]);
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export const FieldErrorSchema = z.object({
  field: z.string().min(1),
  message: z.string().min(1),
});
export type FieldError = z.infer<typeof FieldErrorSchema>;

/** Unified RFC 9457 Problem Details envelope (application/problem+json). */
export const ProblemDetailsSchema = z.object({
  type: z.string().min(1),
  title: z.string().min(1),
  status: z.number().int().min(400).max(599),
  detail: z.string().min(1),
  error_code: ErrorCodeSchema,
  trace_id: z.string().min(1),
  field_errors: z.array(FieldErrorSchema).optional(),
});
export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>;

export function createProblemDetails(input: ProblemDetails): ProblemDetails {
  return ProblemDetailsSchema.parse(input);
}

/** Health & Readiness schemas across Nginx, Gateway (-gw), and Business Logic (-bl). */
export const DependencyStatusSchema = z.enum(['ok', 'degraded', 'down']);
export type DependencyStatus = z.infer<typeof DependencyStatusSchema>;

export const DependencyCheckSchema = z.object({
  status: DependencyStatusSchema,
  latency_ms: z.number().nonnegative().optional(),
  detail: z.string().optional(),
});
export type DependencyCheck = z.infer<typeof DependencyCheckSchema>;

export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.string().min(1),
  version: z.string().min(1),
  timestamp: z.string().datetime(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const ReadinessResponseSchema = z.object({
  status: DependencyStatusSchema,
  service: z.string().min(1),
  version: z.string().min(1),
  timestamp: z.string().datetime(),
  checks: z.record(z.string(), DependencyCheckSchema),
});
export type ReadinessResponse = z.infer<typeof ReadinessResponseSchema>;

/** System metadata returned by -bl -> -gw /api/v1/meta and displayed by all Stage 1 clients. */
export const SystemMetaResponseSchema = z.object({
  product: z.literal('Linzer Hub'),
  service: z.string().min(1),
  version: z.string().min(1),
  stage: z.string().min(1),
  environment: z.string().min(1),
  architecture: z.object({
    gateway: z.literal('linzer-examples-ffapp-gw'),
    business_logic: z.literal('linzer-examples-ffapp-bl'),
    shared: z.literal('linzer-examples-ffapp-shared'),
    edge_proxy: z.literal('nginx'),
  }),
  seeded_personas: z.number().int().nonnegative(),
  seeded_workspaces: z.number().int().nonnegative(),
  timestamp: z.string().datetime(),
});
export type SystemMetaResponse = z.infer<typeof SystemMetaResponseSchema>;

/** Centralized feature flags, maintenance mode, and min-version config (ARC-016). */
export const PublicConfigResponseSchema = z.object({
  maintenance_mode: z.boolean(),
  min_client_versions: z.object({
    web: z.string().min(1),
    desktop: z.string().min(1),
    ios: z.string().min(1),
    android: z.string().min(1),
  }),
  legal_versions: z.object({
    terms: z.string().min(1),
    privacy: z.string().min(1),
  }),
  feature_flags: z.record(z.string(), z.boolean()),
});
export type PublicConfigResponse = z.infer<typeof PublicConfigResponseSchema>;

/** Domain enums shared across -bl, -gw, and UIs. */
export const WorkspaceRoleSchema = z.enum(['owner', 'admin', 'member', 'viewer']);
export type WorkspaceRole = z.infer<typeof WorkspaceRoleSchema>;

export const VisibilitySchema = z.enum(['private', 'unlisted', 'followers', 'public']);
export type Visibility = z.infer<typeof VisibilitySchema>;

export const SubscriptionStatusSchema = z.enum([
  'free',
  'trialing',
  'active',
  'past_due',
  'grace_period',
  'on_hold',
  'paused',
  'canceled',
  'revoked',
]);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

export const PaginationCursorSchema = z.object({
  next_cursor: z.string().nullable(),
  has_more: z.boolean(),
});
export type PaginationCursor = z.infer<typeof PaginationCursorSchema>;

/** Internal Gateway -> Business Logic trusted context headers (ARC-018). */
export const InternalAuthHeadersSchema = z.object({
  'x-internal-service-token': z.string().min(16),
  'x-request-id': z.string().min(1),
  traceparent: z.string().min(1).optional(),
  'x-auth-user-id': z.string().uuid().optional(),
  'x-auth-tenant-id': z.string().uuid().optional(),
  'x-auth-role': WorkspaceRoleSchema.optional(),
});
export type InternalAuthHeaders = z.infer<typeof InternalAuthHeadersSchema>;

/** WebSocket event envelope (pubsub:tenant:{wid} -> -gw WS gateway). */
export const WsEventTypeSchema = z.enum([
  'item.updated',
  'comment.created',
  'presence.changed',
  'notification.created',
  'job.progress',
  'entitlement.updated',
  'rtc.signal',
]);
export type WsEventType = z.infer<typeof WsEventTypeSchema>;

export const WsEventEnvelopeSchema = z.object({
  event_id: z.string().min(1),
  type: WsEventTypeSchema,
  tenant_id: z.string().uuid(),
  timestamp: z.string().datetime(),
  payload: z.record(z.string(), z.unknown()),
});
export type WsEventEnvelope = z.infer<typeof WsEventEnvelopeSchema>;

/** AI EU Art. 50 provenance metadata schema. */
export const AiProvenanceSchema = z.object({
  model: z.string().min(1),
  provider: z.string().min(1),
  disclosure: z.string().min(1),
  grounded_confidence: z.number().min(0).max(1),
});
export type AiProvenance = z.infer<typeof AiProvenanceSchema>;

/** Default-off consent preferences contract (NFR-PRV-001). */
export const ConsentStateSchema = z.object({
  essential: z.literal(true),
  analytics: z.boolean(),
  replay: z.boolean(),
  advertising: z.boolean(),
  updated_at: z.string().datetime().optional(),
});
export type ConsentState = z.infer<typeof ConsentStateSchema>;
