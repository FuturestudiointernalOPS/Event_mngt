/**
 * Claims carried by the short-lived access token. Minimal by design: no tenant
 * identifiers, no permissions. Those are resolved per request from the database so
 * revocation, role changes and membership removal take effect immediately.
 */
export interface AccessTokenPayload {
  /** User id */
  sub: string;
  /** Session id, so a session can be revoked while its access token is still valid */
  sid: string;
  email: string;
  /** Token type discriminator: always 'access' */
  typ: 'access';
  /** Platform administrator flag (platform console only) */
  pad?: boolean;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  sessionId: string;
  isPlatformAdmin: boolean;
}

/** Result of resolving a workspace slug for the authenticated user. */
export interface TenantAccess {
  organizationId: string;
  membershipId: string;
  roleKey: string;
  /** Effective capabilities: entitlement ∩ (role ∪ direct), dependencies satisfied. */
  capabilities: string[];
  /** Raw organisation entitlement, kept for management screens. */
  organizationCapabilities: string[];
  /** Capabilities implied by the member's role. */
  roleCapabilities: string[];
  /** Capabilities granted directly to the membership. */
  directCapabilities: string[];
  /** Legacy permissions implied by the effective capabilities (compatibility only). */
  permissions: string[];
  /**
   * True when a platform administrator entered the workspace without being a member: full
   * administrator rights inside the organisation's entitlements, every entry audited.
   */
  support?: boolean;
  /** Set for check-in agents: the only events they may reach. Undefined means all. */
  eventScope?: Array<{ id: string; slug: string }>;
}

/**
 * A registrant acting through the credential in their e-mailed link. The organisation was
 * proven by the secret token inside that organisation's scope, never trusted from the client.
 */
export interface ParticipantAccess {
  organizationId: string;
  registrationId: string;
  eventId: string;
  badgeReference: string;
  /** The badge token from the credential, used only to render the participant's own QR. */
  badgeToken: string;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
