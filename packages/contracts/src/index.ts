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
  'x-auth-session-id': z.string().uuid().optional(),
  'x-auth-is-admin': z.enum(['true', 'false']).optional(),
  'x-auth-tenant-id': z.string().uuid().optional(),
  'x-auth-role': WorkspaceRoleSchema.optional(),
});
export type InternalAuthHeaders = z.infer<typeof InternalAuthHeadersSchema>;

/** Regional formatting & notification preferences shared across profile APIs and clients. */
export const RegionalPrefsSchema = z.object({
  unit_system: z.enum(['metric', 'imperial']).default('metric'),
  clock: z.enum(['12h', '24h']).default('24h'),
  week_start: z.enum(['mon', 'sun']).default('mon'),
  currency: z.string().min(3).max(3).default('USD'),
});
export type RegionalPrefs = z.infer<typeof RegionalPrefsSchema>;

export const NotificationPrefsSchema = z.object({
  security_alerts: z.literal(true).default(true),
  transactional: z.boolean().default(true),
  marketing: z.boolean().default(false),
});
export type NotificationPrefs = z.infer<typeof NotificationPrefsSchema>;

export const WorkspaceMembershipSummarySchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  role: WorkspaceRoleSchema,
});
export type WorkspaceMembershipSummary = z.infer<typeof WorkspaceMembershipSummarySchema>;

export const UserProfileSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  email_verified: z.boolean(),
  phone_e164: z.string().nullable(),
  display_name: z.string().min(1),
  locale: z.string().min(2),
  timezone: z.string().min(1),
  regional_prefs: RegionalPrefsSchema,
  notification_prefs: NotificationPrefsSchema,
  is_guest: z.boolean(),
  is_system_admin: z.boolean(),
  mfa_enabled: z.boolean(),
  passkey_count: z.number().int().nonnegative(),
  workspaces: z.array(WorkspaceMembershipSummarySchema),
  created_at: z.string().datetime(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

/** Stage 2 Identity, Sessions, OAuth, MFA, Passkeys, RBAC & GDPR DTOs. */
export const RegisterRequestSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
  display_name: z.string().trim().min(1).max(100),
  redirect_to: z.string().max(512).optional(),
  device_name: z.string().trim().min(1).max(120).optional(),
  birth_year: z.number().int().min(1900).max(2026).optional(),
  region: z.string().trim().min(2).max(16).optional(),
  attestation_token: z.string().trim().min(1).max(512).optional(),
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
  totp_code: z.string().regex(/^\d{6}$/).optional(),
  recovery_code: z.string().trim().min(6).max(32).optional(),
  redirect_to: z.string().max(512).optional(),
  device_name: z.string().trim().min(1).max(120).optional(),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const RefreshRequestSchema = z.object({
  refresh_token: z.string().min(16).optional(),
});
export type RefreshRequest = z.infer<typeof RefreshRequestSchema>;

export const GuestCreateRequestSchema = z.object({
  display_name: z.string().trim().min(1).max(100).optional(),
  device_name: z.string().trim().min(1).max(120).optional(),
});
export type GuestCreateRequest = z.infer<typeof GuestCreateRequestSchema>;

export const GuestMigrateRequestSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
  display_name: z.string().trim().min(1).max(100),
});
export type GuestMigrateRequest = z.infer<typeof GuestMigrateRequestSchema>;

export const AuthTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
  refresh_token: z.string().min(16).optional(),
  csrf_token: z.string().min(16).optional(),
  mfa_required: z.boolean().optional(),
  user: UserProfileSchema,
  redirect_to: z.string().optional(),
  dev_verification_token: z.string().optional(),
});
export type AuthTokenResponse = z.infer<typeof AuthTokenResponseSchema>;

export const VerifyEmailRequestSchema = z.object({
  token: z.string().min(12),
});
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequestSchema>;

export const PasswordResetRequestSchema = z.object({
  email: z.string().email().max(254),
});
export type PasswordResetRequest = z.infer<typeof PasswordResetRequestSchema>;

export const PasswordResetConfirmSchema = z.object({
  token: z.string().min(12),
  new_password: z.string().min(8).max(128),
});
export type PasswordResetConfirm = z.infer<typeof PasswordResetConfirmSchema>;

export const PasswordResetRequestResponseSchema = z.object({
  accepted: z.literal(true),
  dev_reset_token: z.string().optional(),
});
export type PasswordResetRequestResponse = z.infer<typeof PasswordResetRequestResponseSchema>;

export const SmsOtpRequestSchema = z.object({
  phone: z.string().trim().min(5).max(32),
  country_code: z.string().length(2).optional(),
});
export type SmsOtpRequest = z.infer<typeof SmsOtpRequestSchema>;

export const SmsOtpRequestResponseSchema = z.object({
  accepted: z.literal(true),
  phone_e164: z.string(),
  expires_in: z.number().int().positive(),
  dev_otp_code: z.string().optional(),
});
export type SmsOtpRequestResponse = z.infer<typeof SmsOtpRequestResponseSchema>;

export const SmsOtpVerifySchema = z.object({
  phone_e164: z.string().regex(/^\+[1-9]\d{6,14}$/),
  code: z.string().regex(/^\d{6}$/),
});
export type SmsOtpVerify = z.infer<typeof SmsOtpVerifySchema>;

export const TotpSetupResponseSchema = z.object({
  secret: z.string().min(16),
  otpauth_uri: z.string().min(10),
  recovery_codes: z.array(z.string().min(6)),
});
export type TotpSetupResponse = z.infer<typeof TotpSetupResponseSchema>;

export const TotpCodeRequestSchema = z.object({
  code: z.string().regex(/^\d{6}$/),
});
export type TotpCodeRequest = z.infer<typeof TotpCodeRequestSchema>;

export const RecoveryCodesResponseSchema = z.object({
  recovery_codes: z.array(z.string().min(6)),
});
export type RecoveryCodesResponse = z.infer<typeof RecoveryCodesResponseSchema>;

export const PasskeyRegisterOptionsResponseSchema = z.object({
  challenge: z.string().min(16),
  rp_id: z.string().min(1),
  rp_name: z.string().min(1),
  user_id: z.string().uuid(),
  user_name: z.string().min(1),
});
export type PasskeyRegisterOptionsResponse = z.infer<typeof PasskeyRegisterOptionsResponseSchema>;

export const PasskeyRegisterVerifyRequestSchema = z.object({
  challenge: z.string().min(16),
  credential_id: z.string().min(8).max(256),
  public_key_spki_b64: z.string().min(16),
  label: z.string().trim().min(1).max(80).default('Primary Passkey'),
  transports: z.array(z.string()).default(['internal']),
});
export type PasskeyRegisterVerifyRequest = z.infer<typeof PasskeyRegisterVerifyRequestSchema>;

export const PasskeyLoginOptionsRequestSchema = z.object({
  email: z.string().email().max(254),
});
export type PasskeyLoginOptionsRequest = z.infer<typeof PasskeyLoginOptionsRequestSchema>;

export const PasskeyLoginOptionsResponseSchema = z.object({
  challenge: z.string().min(16),
  rp_id: z.string().min(1),
  allow_credentials: z.array(z.string()),
});
export type PasskeyLoginOptionsResponse = z.infer<typeof PasskeyLoginOptionsResponseSchema>;

export const PasskeyLoginVerifyRequestSchema = z.object({
  challenge: z.string().min(16),
  credential_id: z.string().min(8).max(256),
  signature_b64: z.string().min(16),
  device_name: z.string().trim().min(1).max(120).optional(),
});
export type PasskeyLoginVerifyRequest = z.infer<typeof PasskeyLoginVerifyRequestSchema>;

export const OAuthProviderSchema = z.enum(['mock_oidc', 'google', 'github', 'apple']);
export type OAuthProvider = z.infer<typeof OAuthProviderSchema>;

export const OAuthStartQuerySchema = z.object({
  redirect_to: z.string().max(512).optional(),
  code_challenge: z.string().min(16).optional(),
});
export type OAuthStartQuery = z.infer<typeof OAuthStartQuerySchema>;

export const OAuthStartResponseSchema = z.object({
  provider: OAuthProviderSchema,
  authorization_url: z.string().url(),
  state: z.string().min(16),
  dev_code_verifier: z.string().optional(),
  dev_code: z.string().optional(),
});
export type OAuthStartResponse = z.infer<typeof OAuthStartResponseSchema>;

export const OAuthCallbackRequestSchema = z.object({
  code: z.string().min(8),
  state: z.string().min(16),
  code_verifier: z.string().min(16),
  email: z.string().email().optional(),
  display_name: z.string().trim().min(1).max(100).optional(),
  redirect_to: z.string().max(512).optional(),
  device_name: z.string().trim().min(1).max(120).optional(),
});
export type OAuthCallbackRequest = z.infer<typeof OAuthCallbackRequestSchema>;

export const UpdateProfileRequestSchema = z.object({
  display_name: z.string().trim().min(1).max(100).optional(),
  locale: z.enum(['en', 'he']).optional(),
  timezone: z.string().min(1).max(64).optional(),
  regional_prefs: RegionalPrefsSchema.optional(),
  notification_prefs: z
    .object({
      transactional: z.boolean().optional(),
      marketing: z.boolean().optional(),
    })
    .optional(),
  new_email: z.string().email().max(254).optional(),
});
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const SessionSummarySchema = z.object({
  id: z.string().uuid(),
  family_id: z.string().uuid(),
  device_name: z.string(),
  user_agent: z.string(),
  ip_address: z.string(),
  current: z.boolean(),
  last_active_at: z.string().datetime(),
  expires_at: z.string().datetime(),
  created_at: z.string().datetime(),
});
export type SessionSummary = z.infer<typeof SessionSummarySchema>;

export const LinkedIdentitySchema = z.object({
  id: z.string().uuid(),
  provider: OAuthProviderSchema,
  provider_subject: z.string().min(1),
  provider_email: z.string().nullable(),
  created_at: z.string().datetime(),
});
export type LinkedIdentity = z.infer<typeof LinkedIdentitySchema>;

export const LinkIdentityRequestSchema = z.object({
  provider: OAuthProviderSchema,
  provider_subject: z.string().min(1).max(200),
  provider_email: z.string().email().max(254),
});
export type LinkIdentityRequest = z.infer<typeof LinkIdentityRequestSchema>;

export const GdprExportJobSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['queued', 'processing', 'completed', 'failed']),
  progress_pct: z.number().int().min(0).max(100),
  object_key: z.string().nullable(),
  json_payload: z.record(z.string(), z.unknown()).nullable(),
  csv_payload: z.string().nullable(),
  created_at: z.string().datetime(),
  completed_at: z.string().datetime().nullable(),
});
export type GdprExportJob = z.infer<typeof GdprExportJobSchema>;

export const AccountDeletionRequestSchema = z.object({
  email: z.string().email().max(254),
});
export type AccountDeletionRequest = z.infer<typeof AccountDeletionRequestSchema>;

export const AccountDeletionRequestResponseSchema = z.object({
  accepted: z.literal(true),
  dev_deletion_token: z.string().optional(),
});
export type AccountDeletionRequestResponse = z.infer<typeof AccountDeletionRequestResponseSchema>;

export const AccountDeletionConfirmSchema = z.object({
  token: z.string().min(12),
});
export type AccountDeletionConfirm = z.infer<typeof AccountDeletionConfirmSchema>;

export const JwksKeySchema = z.object({
  kty: z.literal('OKP'),
  crv: z.literal('Ed25519'),
  alg: z.literal('EdDSA'),
  use: z.literal('sig'),
  kid: z.string().min(1),
  x: z.string().min(1),
});
export type JwksKey = z.infer<typeof JwksKeySchema>;

export const JwksResponseSchema = z.object({
  keys: z.array(JwksKeySchema),
});
export type JwksResponse = z.infer<typeof JwksResponseSchema>;

export const RbacActionSchema = z.enum([
  'workspace:read',
  'workspace:manage',
  'member:invite',
  'item:write',
  'admin:access',
]);
export type RbacAction = z.infer<typeof RbacActionSchema>;

export const RbacCheckResponseSchema = z.object({
  allowed: z.boolean(),
  role: z.string().min(1),
  action: RbacActionSchema,
  reason: z.string().optional(),
});
export type RbacCheckResponse = z.infer<typeof RbacCheckResponseSchema>;

/** WebSocket event envelope (pubsub:tenant:{wid} -> -gw WS gateway). */
export const WsEventTypeSchema = z.enum([
  'item.created',
  'item.updated',
  'item.deleted',
  'comment.created',
  'media.ready',
  'media.infected',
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

/** Default-off consent preferences contract (NFR-PRV-001). */
export const ConsentStateSchema = z.object({
  essential: z.literal(true),
  analytics: z.boolean(),
  replay: z.boolean(),
  advertising: z.boolean(),
  updated_at: z.string().datetime().optional(),
});
export type ConsentState = z.infer<typeof ConsentStateSchema>;

/** Stage 3 Workspaces, Invites, Items, Search, Comments, Media, Imports, Admin & Realtime DTOs. */
export const CreateWorkspaceRequestSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{2,48}[a-z0-9]$/)
    .optional(),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).default(''),
  is_public_hub: z.boolean().default(false),
});
export type CreateWorkspaceRequest = z.infer<typeof CreateWorkspaceRequestSchema>;

export const UpdateWorkspaceRequestSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  is_public_hub: z.boolean().optional(),
});
export type UpdateWorkspaceRequest = z.infer<typeof UpdateWorkspaceRequestSchema>;

export const WorkspaceMemberDtoSchema = z.object({
  user_id: z.string().uuid(),
  email: z.string().email(),
  display_name: z.string().min(1),
  role: WorkspaceRoleSchema,
  joined_at: z.string().datetime(),
});
export type WorkspaceMemberDto = z.infer<typeof WorkspaceMemberDtoSchema>;

export const WorkspaceDtoSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  is_public_hub: z.boolean(),
  owner_user_id: z.string().uuid(),
  role: WorkspaceRoleSchema.optional(),
  member_count: z.number().int().nonnegative().optional(),
  item_count: z.number().int().nonnegative().optional(),
  created_at: z.string().datetime(),
});
export type WorkspaceDto = z.infer<typeof WorkspaceDtoSchema>;

export const WorkspaceInviteRequestSchema = z.object({
  email: z.string().email().max(254),
  role: WorkspaceRoleSchema.default('member'),
});
export type WorkspaceInviteRequest = z.infer<typeof WorkspaceInviteRequestSchema>;

export const WorkspaceInviteResponseSchema = z.object({
  id: z.string().uuid(),
  workspace_id: z.string().uuid(),
  email: z.string().email(),
  role: WorkspaceRoleSchema,
  expires_at: z.string().datetime(),
  dev_invite_token: z.string().optional(),
});
export type WorkspaceInviteResponse = z.infer<typeof WorkspaceInviteResponseSchema>;

export const AcceptInviteResponseSchema = z.object({
  accepted: z.literal(true),
  workspace: WorkspaceDtoSchema,
  role: WorkspaceRoleSchema,
});
export type AcceptInviteResponse = z.infer<typeof AcceptInviteResponseSchema>;

export const ItemKindSchema = z.enum(['doc', 'note', 'task', 'event']);
export type ItemKind = z.infer<typeof ItemKindSchema>;

export const ItemStatusSchema = z.enum(['draft', 'open', 'in_progress', 'done', 'archived']);
export type ItemStatus = z.infer<typeof ItemStatusSchema>;

export const CreateItemRequestSchema = z.object({
  kind: ItemKindSchema.default('doc'),
  title: z.string().trim().min(1).max(200),
  body_markdown: z.string().max(50_000).default(''),
  visibility: VisibilitySchema.default('private'),
  status: ItemStatusSchema.default('open'),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
});
export type CreateItemRequest = z.infer<typeof CreateItemRequestSchema>;

export const UpdateItemRequestSchema = z.object({
  kind: ItemKindSchema.optional(),
  title: z.string().trim().min(1).max(200).optional(),
  body_markdown: z.string().max(50_000).optional(),
  visibility: VisibilitySchema.optional(),
  status: ItemStatusSchema.optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
});
export type UpdateItemRequest = z.infer<typeof UpdateItemRequestSchema>;

export const ItemDtoSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  author_id: z.string().uuid(),
  author_name: z.string().optional(),
  kind: ItemKindSchema,
  title: z.string().min(1),
  body_markdown: z.string(),
  body_html_sanitized: z.string(),
  visibility: VisibilitySchema,
  status: ItemStatusSchema,
  tags: z.array(z.string()),
  version: z.number().int().positive(),
  etag: z.string().min(2),
  deleted_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});
export type ItemDto = z.infer<typeof ItemDtoSchema>;

export const ItemListResponseSchema = z.object({
  data: z.array(ItemDtoSchema),
  page: PaginationCursorSchema,
});
export type ItemListResponse = z.infer<typeof ItemListResponseSchema>;

export const SearchItemsQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  kind: ItemKindSchema.optional(),
  visibility: VisibilitySchema.optional(),
  tag: z.string().trim().max(40).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export type SearchItemsQuery = z.infer<typeof SearchItemsQuerySchema>;

export const SavedSearchDtoSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  user_id: z.string().uuid(),
  name: z.string().min(1).max(80),
  query_params: z.record(z.string(), z.unknown()),
  created_at: z.string().datetime(),
});
export type SavedSearchDto = z.infer<typeof SavedSearchDtoSchema>;

export const CreateSavedSearchRequestSchema = z.object({
  name: z.string().trim().min(1).max(80),
  query_params: z.record(z.string(), z.unknown()),
});
export type CreateSavedSearchRequest = z.infer<typeof CreateSavedSearchRequestSchema>;

export const TrashEmptyResponseSchema = z.object({
  purged_count: z.number().int().nonnegative(),
});
export type TrashEmptyResponse = z.infer<typeof TrashEmptyResponseSchema>;

export const ItemCommentDtoSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  item_id: z.string().uuid(),
  parent_comment_id: z.string().uuid().nullable(),
  author_id: z.string().uuid(),
  author_name: z.string(),
  body_markdown: z.string(),
  body_html_sanitized: z.string(),
  created_at: z.string().datetime(),
  edited_at: z.string().datetime().nullable(),
});
export type ItemCommentDto = z.infer<typeof ItemCommentDtoSchema>;

export const CreateCommentRequestSchema = z.object({
  body_markdown: z.string().trim().min(1).max(4000),
  parent_comment_id: z.string().uuid().nullable().optional(),
});
export type CreateCommentRequest = z.infer<typeof CreateCommentRequestSchema>;

export const ToggleReactionRequestSchema = z.object({
  emoji: z.string().trim().min(1).max(16),
  comment_id: z.string().uuid().nullable().optional(),
});
export type ToggleReactionRequest = z.infer<typeof ToggleReactionRequestSchema>;

export const ItemReactionSummarySchema = z.object({
  emoji: z.string().min(1),
  count: z.number().int().nonnegative(),
  viewer_reacted: z.boolean(),
});
export type ItemReactionSummary = z.infer<typeof ItemReactionSummarySchema>;

export const ItemActivityDtoSchema = z.object({
  id: z.string().uuid(),
  action: z.string().min(1),
  actor_id: z.string().uuid(),
  actor_name: z.string().optional(),
  diff_summary: z.record(z.string(), z.unknown()),
  created_at: z.string().datetime(),
});
export type ItemActivityDto = z.infer<typeof ItemActivityDtoSchema>;

export const FollowStatusResponseSchema = z.object({
  following: z.boolean(),
  follower_id: z.string().uuid(),
  followee_id: z.string().uuid(),
});
export type FollowStatusResponse = z.infer<typeof FollowStatusResponseSchema>;

export const PublicWorkspaceHubSchema = z.object({
  workspace: WorkspaceDtoSchema,
  items: z.array(ItemDtoSchema),
});
export type PublicWorkspaceHub = z.infer<typeof PublicWorkspaceHubSchema>;

export const MediaScanStatusSchema = z.enum(['quarantined', 'scanning', 'available', 'infected', 'rejected']);
export type MediaScanStatus = z.infer<typeof MediaScanStatusSchema>;

export const MediaPresignRequestSchema = z.object({
  filename: z.string().trim().min(1).max(180),
  mime_type: z.string().trim().min(3).max(100),
  size_bytes: z.number().int().positive().max(10_485_760),
  item_id: z.string().uuid().nullable().optional(),
});
export type MediaPresignRequest = z.infer<typeof MediaPresignRequestSchema>;

export const MediaAssetDtoSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  uploader_id: z.string().uuid(),
  item_id: z.string().uuid().nullable(),
  object_key: z.string().min(1),
  filename: z.string().optional(),
  mime_type: z.string().min(1),
  size_bytes: z.number().int().nonnegative(),
  blurhash: z.string().nullable(),
  scan_status: MediaScanStatusSchema,
  exif_stripped: z.boolean(),
  created_at: z.string().datetime(),
});
export type MediaAssetDto = z.infer<typeof MediaAssetDtoSchema>;

export const MediaPresignResponseSchema = z.object({
  asset: MediaAssetDtoSchema,
  upload_path: z.string().min(1),
  expires_in_sec: z.number().int().positive(),
});
export type MediaPresignResponse = z.infer<typeof MediaPresignResponseSchema>;

export const CreateImportRequestSchema = z.object({
  format: z.enum(['csv', 'json']),
  payload: z.string().min(2).max(200_000),
});
export type CreateImportRequest = z.infer<typeof CreateImportRequestSchema>;

export const ImportJobDtoSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  kind: z.string().min(1),
  status: z.enum(['queued', 'processing', 'completed', 'failed']),
  progress_pct: z.number().int().min(0).max(100),
  created_items: z.number().int().nonnegative().optional(),
  error_detail: z.string().nullable(),
  created_at: z.string().datetime(),
});
export type ImportJobDto = z.infer<typeof ImportJobDtoSchema>;

export const ChangelogEntrySchema = z.object({
  version: z.string().min(1),
  date: z.string().min(1),
  title: z.string().min(1),
  highlights: z.array(z.string().min(1)),
});
export type ChangelogEntry = z.infer<typeof ChangelogEntrySchema>;

export const AdminAuditLogDtoSchema = z.object({
  id: z.string().uuid(),
  created_at: z.string().datetime(),
  tenant_id: z.string().uuid().nullable(),
  actor_hash: z.string().min(1),
  action: z.string().min(1),
  target_type: z.string().min(1),
  target_id: z.string().min(1),
  metadata: z.record(z.string(), z.unknown()),
  trace_id: z.string().min(1),
  row_hash: z.string().min(1),
});
export type AdminAuditLogDto = z.infer<typeof AdminAuditLogDtoSchema>;

export const AdminAuditVerifyResponseSchema = z.object({
  valid: z.boolean(),
  checked_rows: z.number().int().nonnegative(),
  broken_at_id: z.string().uuid().nullable(),
});
export type AdminAuditVerifyResponse = z.infer<typeof AdminAuditVerifyResponseSchema>;

export const WsTicketResponseSchema = z.object({
  ticket: z.string().min(16),
  expires_in: z.number().int().positive(),
});
export type WsTicketResponse = z.infer<typeof WsTicketResponseSchema>;

/** Stage 4 Security Hardening, Notifications, Compliance, Support & Operations DTOs. */
export const UpdateConsentRequestSchema = z.object({
  anon_subject_id: z.string().trim().min(4).max(128).optional(),
  analytics: z.boolean(),
  replay: z.boolean(),
  advertising: z.boolean(),
  att_status: z.string().trim().max(32).optional(),
});
export type UpdateConsentRequest = z.infer<typeof UpdateConsentRequestSchema>;

export const UserConsentRecordSchema = ConsentStateSchema.extend({
  id: z.string().uuid().optional(),
  anon_subject_id: z.string().nullable().optional(),
  att_status: z.string().nullable().optional(),
});
export type UserConsentRecord = z.infer<typeof UserConsentRecordSchema>;

export const LegalDocumentDtoSchema = z.object({
  id: z.string().uuid(),
  doc_type: z.enum(['terms', 'privacy']),
  version: z.string().min(1),
  title: z.string().min(1),
  content_md: z.string().min(1),
  effective_at: z.string().datetime(),
  requires_reacceptance: z.boolean(),
  accepted_at: z.string().datetime().nullable().optional(),
});
export type LegalDocumentDto = z.infer<typeof LegalDocumentDtoSchema>;

export const LegalStatusResponseSchema = z.object({
  documents: z.array(LegalDocumentDtoSchema),
  pending_reacceptance: z.array(z.enum(['terms', 'privacy'])),
});
export type LegalStatusResponse = z.infer<typeof LegalStatusResponseSchema>;

export const AcceptLegalRequestSchema = z.object({
  doc_types: z.array(z.enum(['terms', 'privacy'])).min(1),
});
export type AcceptLegalRequest = z.infer<typeof AcceptLegalRequestSchema>;

export const OssLicenseEntrySchema = z.object({
  name: z.string().min(1),
  version: z.string().min(1),
  license: z.string().min(1),
  repository: z.string().optional(),
  scope: z.string().min(1),
});
export type OssLicenseEntry = z.infer<typeof OssLicenseEntrySchema>;

export const NotificationCategorySchema = z.enum(['security', 'workspace', 'transactional', 'marketing', 'system']);
export type NotificationCategory = z.infer<typeof NotificationCategorySchema>;

export const NotificationItemDtoSchema = z.object({
  id: z.string().uuid(),
  category: NotificationCategorySchema,
  title: z.string().min(1),
  body: z.string().min(1),
  deep_link: z.string().min(1),
  read_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
});
export type NotificationItemDto = z.infer<typeof NotificationItemDtoSchema>;

export const NotificationListResponseSchema = z.object({
  items: z.array(NotificationItemDtoSchema),
  unread_count: z.number().int().nonnegative(),
});
export type NotificationListResponse = z.infer<typeof NotificationListResponseSchema>;

export const NotificationCenterPreferencesSchema = z.object({
  channel_rules: z.object({
    push: z.boolean().default(true),
    email: z.boolean().default(true),
    in_app: z.boolean().default(true),
    sms_fallback: z.boolean().default(false),
  }),
  quiet_start: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  quiet_end: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  timezone: z.string().min(1).default('UTC'),
  marketing_unsubscribed: z.boolean().default(false),
  one_click_unsubscribe_url: z.string().optional(),
});
export type NotificationCenterPreferences = z.infer<typeof NotificationCenterPreferencesSchema>;

export const UpdateNotificationPreferencesRequestSchema = z.object({
  channel_rules: z
    .object({
      push: z.boolean(),
      email: z.boolean(),
      in_app: z.boolean(),
      sms_fallback: z.boolean(),
    })
    .optional(),
  quiet_start: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  quiet_end: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  timezone: z.string().min(1).max(64).optional(),
  marketing_unsubscribed: z.boolean().optional(),
});
export type UpdateNotificationPreferencesRequest = z.infer<typeof UpdateNotificationPreferencesRequestSchema>;

export const PushTokenRegisterRequestSchema = z.object({
  platform: z.enum(['web_vapid', 'ios_apns', 'android_fcm', 'desktop']),
  token: z.string().min(8).max(512),
});
export type PushTokenRegisterRequest = z.infer<typeof PushTokenRegisterRequestSchema>;

export const PushTokenRecordSchema = z.object({
  id: z.string().uuid(),
  platform: z.enum(['web_vapid', 'ios_apns', 'android_fcm', 'desktop']),
  token_preview: z.string().min(4),
  last_seen_at: z.string().datetime(),
  revoked_at: z.string().datetime().nullable(),
});
export type PushTokenRecord = z.infer<typeof PushTokenRecordSchema>;

export const ApiKeyScopeSchema = z.enum([
  'workspace:read',
  'workspace:write',
  'webhooks:manage',
  'notifications:read',
]);
export type ApiKeyScope = z.infer<typeof ApiKeyScopeSchema>;

export const ApiKeySummarySchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  name: z.string().min(1),
  prefix: z.string().min(6),
  scopes: z.array(ApiKeyScopeSchema),
  last_used_at: z.string().datetime().nullable(),
  expires_at: z.string().datetime().nullable(),
  revoked_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
});
export type ApiKeySummary = z.infer<typeof ApiKeySummarySchema>;

export const CreateApiKeyRequestSchema = z.object({
  name: z.string().trim().min(2).max(80),
  scopes: z.array(ApiKeyScopeSchema).min(1),
  expires_in_days: z.number().int().min(1).max(365).optional(),
});
export type CreateApiKeyRequest = z.infer<typeof CreateApiKeyRequestSchema>;

export const CreateApiKeyResponseSchema = z.object({
  api_key: ApiKeySummarySchema,
  plaintext_key: z.string().min(20),
});
export type CreateApiKeyResponse = z.infer<typeof CreateApiKeyResponseSchema>;

export const OutboundWebhookSummarySchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  url: z.string().url(),
  events: z.array(z.string().min(1)),
  is_active: z.boolean(),
  created_at: z.string().datetime(),
});
export type OutboundWebhookSummary = z.infer<typeof OutboundWebhookSummarySchema>;

export const CreateWebhookRequestSchema = z.object({
  url: z.string().url().max(512),
  events: z.array(z.string().min(1).max(64)).min(1),
});
export type CreateWebhookRequest = z.infer<typeof CreateWebhookRequestSchema>;

export const UpdateWebhookRequestSchema = z.object({
  url: z.string().url().max(512).optional(),
  events: z.array(z.string().min(1).max(64)).min(1).optional(),
  is_active: z.boolean().optional(),
});
export type UpdateWebhookRequest = z.infer<typeof UpdateWebhookRequestSchema>;

export const CreateReportRequestSchema = z.object({
  tenant_id: z.string().uuid().optional(),
  target_type: z.enum(['item', 'comment', 'user']),
  target_id: z.string().min(1).max(128),
  reason: z.string().trim().min(3).max(500),
});
export type CreateReportRequest = z.infer<typeof CreateReportRequestSchema>;

export const UgcReportDtoSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid().nullable(),
  reporter_id: z.string().uuid(),
  target_type: z.enum(['item', 'comment', 'user']),
  target_id: z.string().min(1),
  reason: z.string().min(1),
  status: z.enum(['open', 'resolved', 'dismissed']),
  moderator_id: z.string().uuid().nullable(),
  resolution_note: z.string().nullable(),
  created_at: z.string().datetime(),
});
export type UgcReportDto = z.infer<typeof UgcReportDtoSchema>;

export const ResolveReportRequestSchema = z.object({
  status: z.enum(['resolved', 'dismissed']),
  resolution_note: z.string().trim().min(2).max(500),
});
export type ResolveReportRequest = z.infer<typeof ResolveReportRequestSchema>;

export const CreateSupportTicketRequestSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  body: z.string().trim().min(10).max(5000),
  app_version: z.string().trim().max(32).optional(),
  os_info: z.string().trim().max(120).optional(),
});
export type CreateSupportTicketRequest = z.infer<typeof CreateSupportTicketRequestSchema>;

export const SupportTicketDtoSchema = z.object({
  id: z.string().uuid(),
  subject: z.string().min(1),
  body: z.string().min(1),
  app_version: z.string().min(1),
  os_info: z.string().min(1),
  trace_id: z.string().min(1),
  status: z.enum(['open', 'in_progress', 'resolved']),
  created_at: z.string().datetime(),
});
export type SupportTicketDto = z.infer<typeof SupportTicketDtoSchema>;

export const FaqArticleDtoSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  locale: z.string().min(2),
  category: z.string().min(1),
  title: z.string().min(1),
  body_md: z.string().min(1),
});
export type FaqArticleDto = z.infer<typeof FaqArticleDtoSchema>;

export const StatusIncidentDtoSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1),
  severity: z.enum(['minor', 'major', 'critical']),
  status: z.enum(['investigating', 'identified', 'monitoring', 'resolved']),
  message: z.string().min(1),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});
export type StatusIncidentDto = z.infer<typeof StatusIncidentDtoSchema>;

export const PublicStatusResponseSchema = z.object({
  overall: DependencyStatusSchema,
  maintenance_mode: z.boolean(),
  version: z.string().min(1),
  timestamp: z.string().datetime(),
  incidents: z.array(StatusIncidentDtoSchema),
});
export type PublicStatusResponse = z.infer<typeof PublicStatusResponseSchema>;

export const DlqJobDtoSchema = z.object({
  id: z.string().uuid(),
  queue_name: z.string().min(1),
  job_type: z.string().min(1),
  payload: z.record(z.string(), z.unknown()),
  error_message: z.string().min(1),
  attempts: z.number().int().nonnegative(),
  status: z.enum(['failed', 'replayed', 'resolved']),
  created_at: z.string().datetime(),
  replayed_at: z.string().datetime().nullable(),
});
export type DlqJobDto = z.infer<typeof DlqJobDtoSchema>;

/** Stage 5 — Billing, Entitlements, Quotas & Ad-Policy Contracts (FR-BILL-001..012, ARC-007, ARC-008, TEC-003). */
export const BillingProviderKindSchema = z.enum(['stripe', 'apple_iap', 'play_billing', 'local_sim']);
export type BillingProviderKind = z.infer<typeof BillingProviderKindSchema>;

export const PlanQuotasSchema = z.object({
  max_seats: z.number().int().nonnegative(),
  max_items: z.number().int().nonnegative(),
  max_storage_bytes: z.number().int().nonnegative(),
  max_ai_tokens_monthly: z.number().int().nonnegative(),
});
export type PlanQuotas = z.infer<typeof PlanQuotasSchema>;

export const BillingPlanSchema = z.object({
  id: z.string().uuid(),
  code: z.string().min(1),
  name: z.string().min(1),
  price_cents: z.number().int().nonnegative(),
  currency: z.string().min(3).max(3),
  localized_price: z.string().min(1),
  interval: z.enum(['month', 'year']),
  trial_days: z.number().int().nonnegative(),
  intro_offer_eligible: z.boolean(),
  quotas: PlanQuotasSchema,
  cancellation_terms: z.string().min(1),
  refund_policy_url: z.string().min(1),
});
export type BillingPlan = z.infer<typeof BillingPlanSchema>;

export const BillingCatalogResponseSchema = z.object({
  plans: z.array(BillingPlanSchema),
  currency: z.string().min(3).max(3),
  country_code: z.string().min(2).max(2),
  vat_rate_pct: z.number().nonnegative(),
});
export type BillingCatalogResponse = z.infer<typeof BillingCatalogResponseSchema>;

export const CheckoutPreviewRequestSchema = z.object({
  plan_code: z.string().min(1).max(64),
  promo_code: z.string().trim().max(32).optional(),
  currency: z.string().min(3).max(3).default('USD'),
  country_code: z.string().min(2).max(2).default('US'),
});
export type CheckoutPreviewRequest = z.infer<typeof CheckoutPreviewRequestSchema>;

export const CheckoutPricingBreakdownSchema = z.object({
  plan_code: z.string().min(1),
  currency: z.string().min(3).max(3),
  interval: z.enum(['month', 'year']),
  subtotal_cents: z.number().int().nonnegative(),
  discount_cents: z.number().int().nonnegative(),
  vat_rate_pct: z.number().nonnegative(),
  vat_cents: z.number().int().nonnegative(),
  total_cents: z.number().int().nonnegative(),
  promo_applied: z.string().nullable(),
  auto_renewal_notice: z.string().min(1),
  cancellation_terms: z.string().min(1),
  refund_policy_url: z.string().min(1),
});
export type CheckoutPricingBreakdown = z.infer<typeof CheckoutPricingBreakdownSchema>;

export const CheckoutRequestSchema = z.object({
  plan_code: z.string().min(1).max(64),
  provider: BillingProviderKindSchema.default('local_sim'),
  promo_code: z.string().trim().max(32).optional(),
  referral_code: z.string().trim().max(64).optional(),
  currency: z.string().min(3).max(3).default('USD'),
  country_code: z.string().min(2).max(2).default('US'),
});
export type CheckoutRequest = z.infer<typeof CheckoutRequestSchema>;

export const UsageMeterKeySchema = z.enum(['seats', 'items', 'storage_bytes', 'ai_tokens']);
export type UsageMeterKey = z.infer<typeof UsageMeterKeySchema>;

export const UsageMeterItemSchema = z.object({
  meter_key: UsageMeterKeySchema,
  used_value: z.number().nonnegative(),
  limit_value: z.number().nonnegative(),
  percent_used: z.number().min(0).max(100),
  warning_80: z.boolean(),
  exceeded_100: z.boolean(),
  warn_80_sent_at: z.string().datetime().nullable(),
});
export type UsageMeterItem = z.infer<typeof UsageMeterItemSchema>;

export const RecoveryBannerKindSchema = z.enum(['none', 'grace_period', 'on_hold', 'past_due', 'revoked']);
export type RecoveryBannerKind = z.infer<typeof RecoveryBannerKindSchema>;

export const WorkspaceEntitlementResponseSchema = z.object({
  tenant_id: z.string().uuid(),
  plan_code: z.string().min(1),
  plan_name: z.string().min(1),
  provider: BillingProviderKindSchema,
  status: SubscriptionStatusSchema,
  ad_free: z.boolean(),
  current_period_end: z.string().datetime().nullable(),
  grace_until: z.string().datetime().nullable(),
  trial_reminder_sent_at: z.string().datetime().nullable(),
  recovery_banner: RecoveryBannerKindSchema,
  quotas: PlanQuotasSchema,
  meters: z.array(UsageMeterItemSchema),
});
export type WorkspaceEntitlementResponse = z.infer<typeof WorkspaceEntitlementResponseSchema>;

export const CheckoutResponseSchema = z.object({
  checkout_id: z.string().min(1),
  status: z.enum(['completed', 'requires_action']),
  checkout_url: z.string().min(1).nullable(),
  pricing: CheckoutPricingBreakdownSchema,
  entitlement: WorkspaceEntitlementResponseSchema,
});
export type CheckoutResponse = z.infer<typeof CheckoutResponseSchema>;

export const BillingPortalResponseSchema = z.object({
  portal_url: z.string().min(1),
  ios_manage_url: z.string().min(1),
  android_manage_url: z.string().min(1),
  provider: BillingProviderKindSchema,
});
export type BillingPortalResponse = z.infer<typeof BillingPortalResponseSchema>;

export const RestorePurchasesRequestSchema = z.object({
  provider: BillingProviderKindSchema.default('apple_iap'),
  receipt_token: z.string().trim().min(4).max(512),
});
export type RestorePurchasesRequest = z.infer<typeof RestorePurchasesRequestSchema>;

export const RestorePurchasesResponseSchema = z.object({
  restored: z.boolean(),
  entitlement: WorkspaceEntitlementResponseSchema,
});
export type RestorePurchasesResponse = z.infer<typeof RestorePurchasesResponseSchema>;

export const PromoValidateRequestSchema = z.object({
  code: z.string().trim().min(2).max(32),
});
export type PromoValidateRequest = z.infer<typeof PromoValidateRequestSchema>;

export const PromoValidateResponseSchema = z.object({
  code: z.string().min(1),
  valid: z.boolean(),
  discount_pct: z.number().int().min(0).max(100),
  remaining_redemptions: z.number().int().nonnegative(),
});
export type PromoValidateResponse = z.infer<typeof PromoValidateResponseSchema>;

export const ReferralAttributionRequestSchema = z.object({
  referral_code: z.string().trim().min(3).max(64),
  campaign: z.string().trim().max(64).optional(),
});
export type ReferralAttributionRequest = z.infer<typeof ReferralAttributionRequestSchema>;

export const ReferralSummaryResponseSchema = z.object({
  my_referral_code: z.string().min(1),
  attributed_by: z.string().nullable(),
  referrals_count: z.number().int().nonnegative(),
  reward_credits: z.number().int().nonnegative(),
});
export type ReferralSummaryResponse = z.infer<typeof ReferralSummaryResponseSchema>;

export const BillingWebhookEventTypeSchema = z.enum([
  'checkout_completed',
  'trial_started',
  'trial_converted',
  'trial_expired',
  'renewal_failed',
  'grace_expired',
  'payment_recovered',
  'hold_expired',
  'paused',
  'resumed',
  'canceled',
  'period_ended',
  'refund',
  'chargeback',
  'family_sharing_revoked',
]);
export type BillingWebhookEventType = z.infer<typeof BillingWebhookEventTypeSchema>;

export const BillingWebhookEventRequestSchema = z.object({
  event_id: z.string().trim().min(3).max(128),
  event_type: BillingWebhookEventTypeSchema,
  tenant_id: z.string().uuid(),
  plan_code: z.string().trim().max(64).optional(),
  reason: z.string().trim().max(256).optional(),
});
export type BillingWebhookEventRequest = z.infer<typeof BillingWebhookEventRequestSchema>;

export const BillingWebhookEventResponseSchema = z.object({
  processed: z.boolean(),
  deduplicated: z.boolean(),
  entitlement: WorkspaceEntitlementResponseSchema,
});
export type BillingWebhookEventResponse = z.infer<typeof BillingWebhookEventResponseSchema>;

export const AdSsvCallbackRequestSchema = z.object({
  transaction_id: z.string().trim().min(4).max(128),
  user_id: z.string().uuid(),
  reward_type: z.string().trim().min(1).max(64).default('bonus_quota_credit'),
  reward_amount: z.coerce.number().int().min(1).max(1000).default(10),
  timestamp: z.coerce.number().int().positive(),
  signature: z.string().min(16).max(256),
});
export type AdSsvCallbackRequest = z.infer<typeof AdSsvCallbackRequestSchema>;

export const AdSsvCallbackResponseSchema = z.object({
  verified: z.boolean(),
  credited: z.boolean(),
  deduplicated: z.boolean(),
  transaction_id: z.string().min(1),
});
export type AdSsvCallbackResponse = z.infer<typeof AdSsvCallbackResponseSchema>;

export const AdSlotConfigResponseSchema = z.object({
  ads_enabled: z.boolean(),
  ad_free: z.boolean(),
  personalized: z.boolean(),
  child_directed: z.boolean(),
  unit_id: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  reason: z.string().min(1),
});
export type AdSlotConfigResponse = z.infer<typeof AdSlotConfigResponseSchema>;

export const DevBillingScenarioSchema = z.enum([
  'activate_pro',
  'reset_free',
  'start_trial_expiring',
  'renewal_failed_grace',
  'grace_to_hold',
  'hold_expired_downgrade',
  'payment_recovered',
  'refund_revoke',
  'chargeback_revoke',
  'family_sharing_revoke',
  'run_trial_reminders',
  'set_meter_usage',
]);
export type DevBillingScenario = z.infer<typeof DevBillingScenarioSchema>;

export const DevBillingSimRequestSchema = z.object({
  tenant_id: z.string().uuid(),
  scenario: DevBillingScenarioSchema,
  meter_key: UsageMeterKeySchema.optional(),
  used_value: z.number().int().nonnegative().optional(),
});
export type DevBillingSimRequest = z.infer<typeof DevBillingSimRequestSchema>;

/** Stage 6 — Observability, Feature Flags, Analytics, Replays, Force-Update & Retention (v1.0.0). */
export const FeatureFlagDtoSchema = z.object({
  key: z.string().min(1),
  enabled: z.boolean(),
  rollout_pct: z.number().int().min(0).max(100),
  updated_at: z.string().datetime(),
});
export type FeatureFlagDto = z.infer<typeof FeatureFlagDtoSchema>;

export const UpdateFeatureFlagRequestSchema = z.object({
  enabled: z.boolean().optional(),
  rollout_pct: z.number().int().min(0).max(100).optional(),
});
export type UpdateFeatureFlagRequest = z.infer<typeof UpdateFeatureFlagRequestSchema>;

export const MinClientVersionsSchema = z.object({
  web: z.string().regex(/^\d+\.\d+\.\d+$/),
  desktop: z.string().regex(/^\d+\.\d+\.\d+$/),
  ios: z.string().regex(/^\d+\.\d+\.\d+$/),
  android: z.string().regex(/^\d+\.\d+\.\d+$/),
});
export type MinClientVersions = z.infer<typeof MinClientVersionsSchema>;

export const TrackAnalyticsEventRequestSchema = z.object({
  event_name: z.string().trim().min(1).max(64),
  funnel_step: z.string().trim().max(64).optional(),
  dwell_ms: z.number().int().min(0).max(86400000).default(0),
  tenant_id: z.string().uuid().optional(),
  consent_analytics: z.boolean().default(false),
  properties: z.record(z.string(), z.unknown()).default({}),
});
export type TrackAnalyticsEventRequest = z.infer<typeof TrackAnalyticsEventRequestSchema>;

export const AnalyticsSummaryResponseSchema = z.object({
  total_events: z.number().int().nonnegative(),
  avg_dwell_ms: z.number().nonnegative(),
  by_event: z.record(z.string(), z.number().int().nonnegative()),
  by_funnel_step: z.record(z.string(), z.number().int().nonnegative()),
});
export type AnalyticsSummaryResponse = z.infer<typeof AnalyticsSummaryResponseSchema>;

export const ReplayDomEventSchema = z.object({
  type: z.string().trim().min(1).max(40),
  timestamp: z.number().int().nonnegative(),
  selector: z.string().max(120).optional(),
  text: z.string().max(500).optional(),
  value: z.string().max(500).optional(),
});
export type ReplayDomEvent = z.infer<typeof ReplayDomEventSchema>;

export const CreateSessionReplayRequestSchema = z.object({
  tenant_id: z.string().uuid().optional(),
  route: z.string().trim().min(1).max(200),
  duration_ms: z.number().int().min(0).max(3600000).default(0),
  consent_replay: z.boolean().default(false),
  events: z.array(ReplayDomEventSchema).max(200).default([]),
});
export type CreateSessionReplayRequest = z.infer<typeof CreateSessionReplayRequestSchema>;

export const SessionReplayDtoSchema = z.object({
  id: z.string().uuid(),
  route: z.string().min(1),
  duration_ms: z.number().int().nonnegative(),
  pii_scrubbed: z.boolean(),
  event_count: z.number().int().nonnegative(),
  events_masked: z.array(ReplayDomEventSchema),
  created_at: z.string().datetime(),
});
export type SessionReplayDto = z.infer<typeof SessionReplayDtoSchema>;

export const RetentionRunResponseSchema = z.object({
  expired_tokens_deleted: z.number().int().nonnegative(),
  aged_trash_deleted: z.number().int().nonnegative(),
  aged_analytics_deleted: z.number().int().nonnegative(),
  audit_partitions_checked: z.number().int().nonnegative(),
  audit_partitions_dropped: z.number().int().nonnegative(),
  ran_at: z.string().datetime(),
});
export type RetentionRunResponse = z.infer<typeof RetentionRunResponseSchema>;

/** Stage 7A — AI Assistant, Tenant-Isolated RAG, Safety Firewall & HITL Approvals (v1.1.0). */
export const AiProvenanceSchema = z.object({
  ai_generated: z.literal(true),
  eu_ai_act_art50_notice: z.string().min(1),
  provider_mode: z.enum(['local_ollama', 'local_sandbox']),
  model: z.string().min(1),
  zero_retention: z.literal(true),
  no_training: z.literal(true),
  generated_at: z.string().datetime(),
});
export type AiProvenance = z.infer<typeof AiProvenanceSchema>;

export const AiCitationSchema = z.object({
  index: z.number().int().positive(),
  item_id: z.string().uuid(),
  title: z.string().min(1),
  excerpt: z.string().min(1),
  score: z.number(),
});
export type AiCitation = z.infer<typeof AiCitationSchema>;

export const AiToolApprovalDtoSchema = z.object({
  id: z.string().uuid(),
  thread_id: z.string().uuid(),
  tool_name: z.string().min(1),
  arguments: z.record(z.string(), z.unknown()),
  status: z.enum(['pending', 'approved', 'rejected', 'executed']),
  result: z.record(z.string(), z.unknown()).nullable().optional(),
  created_at: z.string().datetime(),
  decided_at: z.string().datetime().nullable(),
});
export type AiToolApprovalDto = z.infer<typeof AiToolApprovalDtoSchema>;

export const AiThreadDtoSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  title: z.string().min(1),
  summary_text: z.string().nullable(),
  message_count: z.number().int().nonnegative(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});
export type AiThreadDto = z.infer<typeof AiThreadDtoSchema>;

export const AiMessageDtoSchema = z.object({
  id: z.string().uuid(),
  thread_id: z.string().uuid(),
  role: z.enum(['user', 'assistant', 'tool']),
  content: z.string(),
  citations: z.array(AiCitationSchema).default([]),
  provenance: AiProvenanceSchema.nullable().optional(),
  rating: z.number().int().min(-1).max(1).nullable().default(null),
  tokens_in: z.number().int().nonnegative().default(0),
  tokens_out: z.number().int().nonnegative().default(0),
  created_at: z.string().datetime(),
});
export type AiMessageDto = z.infer<typeof AiMessageDtoSchema>;

export const AiChatRequestSchema = z.object({
  thread_id: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(4000),
  regenerate: z.boolean().default(false),
  min_confidence: z.number().min(0).max(1).optional(),
  acknowledge_disclosure: z.boolean().default(true),
});
export type AiChatRequest = z.infer<typeof AiChatRequestSchema>;

export const AiApprovalDecisionRequestSchema = z.object({
  decision: z.enum(['approve', 'reject']),
});
export type AiApprovalDecisionRequest = z.infer<typeof AiApprovalDecisionRequestSchema>;

export const AiFeedbackRequestSchema = z.object({
  rating: z.union([z.literal(1), z.literal(-1)]),
});
export type AiFeedbackRequest = z.infer<typeof AiFeedbackRequestSchema>;

export const AiSettingsResponseSchema = z.object({
  provider_mode: z.enum(['local_ollama', 'local_sandbox']),
  model: z.string().min(1),
  embedding_model: z.string().min(1),
  zero_retention: z.literal(true),
  no_training: z.literal(true),
  subprocessors: z.array(z.string()),
  eu_ai_act_art50_notice: z.string().min(1),
  min_confidence_default: z.number().min(0).max(1),
  ai_tokens_quota: UsageMeterItemSchema.nullable(),
});
export type AiSettingsResponse = z.infer<typeof AiSettingsResponseSchema>;

/** Stage 7B WebRTC Real-Time Rooms, Signaling, TURN Credentials & QoS Contracts. */
export const RtcSimulcastLayerSchema = z.enum(['audio_only', 'low', 'medium', 'high']);
export type RtcSimulcastLayer = z.infer<typeof RtcSimulcastLayerSchema>;

export const RtcConsentTypeSchema = z.enum(['recording', 'ai_transcription']);
export type RtcConsentType = z.infer<typeof RtcConsentTypeSchema>;

export const RtcRoomDtoSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  host_user_id: z.string().uuid(),
  title: z.string().min(1),
  livekit_room_name: z.string().min(1),
  recording_active: z.boolean(),
  transcription_active: z.boolean(),
  participant_count: z.number().int().nonnegative(),
  started_at: z.string().datetime(),
  ended_at: z.string().datetime().nullable(),
});
export type RtcRoomDto = z.infer<typeof RtcRoomDtoSchema>;

export const CreateRtcRoomRequestSchema = z.object({
  title: z.string().trim().min(2).max(80),
});
export type CreateRtcRoomRequest = z.infer<typeof CreateRtcRoomRequestSchema>;

export const RtcIceServerSchema = z.object({
  urls: z.array(z.string().min(1)).min(1),
  username: z.string().optional(),
  credential: z.string().optional(),
});
export type RtcIceServer = z.infer<typeof RtcIceServerSchema>;

export const RtcJoinTokenRequestSchema = z.object({
  audio_only: z.boolean().default(false),
  display_name: z.string().trim().min(1).max(80).optional(),
});
export type RtcJoinTokenRequest = z.infer<typeof RtcJoinTokenRequestSchema>;

export const RtcRecordingConsentDtoSchema = z.object({
  room_id: z.string().uuid(),
  user_id: z.string().uuid(),
  consent_type: RtcConsentTypeSchema,
  granted: z.boolean(),
  recorded_at: z.string().datetime(),
});
export type RtcRecordingConsentDto = z.infer<typeof RtcRecordingConsentDtoSchema>;

export const RtcJoinTokenResponseSchema = z.object({
  room: RtcRoomDtoSchema,
  livekit_url: z.string().min(1),
  livekit_token: z.string().min(1),
  ice_servers: z.array(RtcIceServerSchema),
  turn_expires_at: z.string().datetime(),
  recording_banner_required: z.boolean(),
  recording_notice: z.string().nullable(),
  simulcast_layers: z.array(RtcSimulcastLayerSchema),
  consents: z.array(RtcRecordingConsentDtoSchema),
});
export type RtcJoinTokenResponse = z.infer<typeof RtcJoinTokenResponseSchema>;

export const RtcRecordingConsentRequestSchema = z.object({
  consent_type: RtcConsentTypeSchema.default('recording'),
  granted: z.boolean(),
});
export type RtcRecordingConsentRequest = z.infer<typeof RtcRecordingConsentRequestSchema>;

export const RtcRecordingToggleRequestSchema = z.object({
  active: z.boolean(),
  consent_type: RtcConsentTypeSchema.default('recording'),
});
export type RtcRecordingToggleRequest = z.infer<typeof RtcRecordingToggleRequestSchema>;

export const RtcQosSampleRequestSchema = z.object({
  rtt_ms: z.number().min(0).max(60000),
  jitter_ms: z.number().min(0).max(10000),
  packet_loss_pct: z.number().min(0).max(100),
  bitrate_kbps: z.number().min(0).max(100000),
  active_layer: RtcSimulcastLayerSchema,
  ice_restart_count: z.number().int().min(0).max(50).default(0),
  audio_only: z.boolean().default(false),
});
export type RtcQosSampleRequest = z.infer<typeof RtcQosSampleRequestSchema>;

export const RtcQosEvaluationResponseSchema = z.object({
  recommended_layer: RtcSimulcastLayerSchema,
  degraded: z.boolean(),
  should_restart_ice: z.boolean(),
  reason: z.string().min(1),
  recorded_at: z.string().datetime(),
});
export type RtcQosEvaluationResponse = z.infer<typeof RtcQosEvaluationResponseSchema>;

export const RtcSignalPayloadSchema = z.object({
  room_id: z.string().uuid(),
  signal_type: z.enum([
    'offer',
    'answer',
    'ice_candidate',
    'ice_restart',
    'recording_state',
    'peer_joined',
    'peer_left',
  ]),
  target_user_id: z.string().uuid().optional(),
  data: z.record(z.string(), z.unknown()).default({}),
});
export type RtcSignalPayload = z.infer<typeof RtcSignalPayloadSchema>;

/** Stage 8 Native OS Polish, PostGIS Geo, Calendar ICS, Voice STT, Attribution & Update Manifest Contracts. */
export const GeoLocationTagRequestSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  label: z.string().trim().min(1).max(120).optional(),
});
export type GeoLocationTagRequest = z.infer<typeof GeoLocationTagRequestSchema>;

export const GeoNearbyItemDtoSchema = z.object({
  item_id: z.string().uuid(),
  title: z.string().min(1),
  geo_label: z.string().nullable(),
  lat: z.number(),
  lng: z.number(),
  distance_meters: z.number().nonnegative(),
});
export type GeoNearbyItemDto = z.infer<typeof GeoNearbyItemDtoSchema>;

export const CalendarIcsRequestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).default(''),
  start_iso: z.string().datetime(),
  duration_minutes: z.number().int().min(5).max(1440).default(30),
  rrule: z.string().trim().max(120).optional(),
  count: z.number().int().min(1).max(52).default(3),
});
export type CalendarIcsRequest = z.infer<typeof CalendarIcsRequestSchema>;

export const CalendarIcsResponseSchema = z.object({
  ics: z.string().min(1),
  occurrences: z.array(z.string().datetime()),
});
export type CalendarIcsResponse = z.infer<typeof CalendarIcsResponseSchema>;

export const VoiceTranscribeRequestSchema = z.object({
  audio_base64: z.string().max(1_000_000).optional(),
  hint_text: z.string().trim().max(1000).optional(),
  language: z.string().trim().min(2).max(10).default('en'),
});
export type VoiceTranscribeRequest = z.infer<typeof VoiceTranscribeRequestSchema>;

export const VoiceTranscribeResponseSchema = z.object({
  text: z.string().min(1),
  language: z.string().min(2),
  provider: z.enum(['local_whisper', 'sandbox_stt']),
  duration_ms: z.number().int().nonnegative(),
});
export type VoiceTranscribeResponse = z.infer<typeof VoiceTranscribeResponseSchema>;

export const DeferredAttributionCreateRequestSchema = z.object({
  workspace_id: z.string().uuid().optional(),
  deep_link_path: z.string().trim().min(1).max(200),
});
export type DeferredAttributionCreateRequest = z.infer<typeof DeferredAttributionCreateRequestSchema>;

export const DeferredAttributionClaimRequestSchema = z.object({
  token: z.string().trim().min(8).max(128),
  platform: z.enum(['ios', 'android', 'desktop', 'web']).default('ios'),
});
export type DeferredAttributionClaimRequest = z.infer<typeof DeferredAttributionClaimRequestSchema>;

export const DeferredAttributionResponseSchema = z.object({
  token: z.string().min(8),
  deep_link_path: z.string().min(1),
  claimed: z.boolean(),
  claimed_at: z.string().datetime().nullable(),
});
export type DeferredAttributionResponse = z.infer<typeof DeferredAttributionResponseSchema>;

export const DesktopUpdateManifestSchema = z.object({
  version: z.string().min(1),
  release_date: z.string().datetime(),
  sha256: z.string().regex(/^[0-9a-fA-F]{64}$/),
  signature_ed25519: z.string().min(16),
  download_url: z.string().url(),
  notes: z.string().min(1),
});
export type DesktopUpdateManifest = z.infer<typeof DesktopUpdateManifestSchema>;
