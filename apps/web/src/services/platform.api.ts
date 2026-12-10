import type {
  CreatePlatformOrganizationRequest,
  ListPlatformUsersQuery,
  OrganizationModules,
  PlatformUserDetail,
  PlatformUserSummary,
  PlatformAccess,
  PlatformAuditEntry,
  PlatformDashboard,
  PlatformEvent,
  OrganizationStatus,
  PlatformOrganizationDetail,
  PlatformOrganizationOverview,
} from '@event-platform/shared';
import { apiRequest, apiRequestWithMeta } from './api-client';

export interface OverviewQuery {
  search?: string;
  status?: OrganizationStatus;
}

/** Platform oversight: every call is authorised by the API for platform administrators only. */
export const platformApi = {
  async overview(query: OverviewQuery): Promise<{ items: PlatformOrganizationOverview[]; total: number }> {
    const params = new URLSearchParams({ page: '1', pageSize: '100' });
    if (query.search) params.set('search', query.search);
    if (query.status) params.set('status', query.status);
    const envelope = await apiRequestWithMeta<PlatformOrganizationOverview[]>(
      `/api/v1/platform/organizations/overview?${params.toString()}`,
    );
    return { items: envelope.data, total: envelope.meta.pagination?.total ?? envelope.data.length };
  },

  detail: (organizationId: string) =>
    apiRequest<PlatformOrganizationDetail>(`/api/v1/platform/organizations/${organizationId}`),

  create: (body: CreatePlatformOrganizationRequest) =>
    apiRequest<PlatformOrganizationDetail>('/api/v1/platform/organizations', { method: 'POST', body }),

  setStatus: (organizationId: string, status: OrganizationStatus, reason?: string) =>
    apiRequest<PlatformOrganizationDetail>(`/api/v1/platform/organizations/${organizationId}/status`, {
      method: 'PATCH',
      body: { status, ...(reason ? { reason } : {}) },
    }),

  dashboard: () => apiRequest<PlatformDashboard>('/api/v1/platform/dashboard'),

  async events(page: number): Promise<{ items: PlatformEvent[]; total: number; pageSize: number }> {
    const envelope = await apiRequestWithMeta<PlatformEvent[]>(`/api/v1/platform/events?page=${page}&pageSize=20`);
    return {
      items: envelope.data,
      total: envelope.meta.pagination?.total ?? envelope.data.length,
      pageSize: envelope.meta.pagination?.pageSize ?? 20,
    };
  },

  access: () => apiRequest<PlatformAccess>('/api/v1/platform/access'),

  async audit(query: { page: number; organizationId?: string; action?: string }): Promise<{
    items: PlatformAuditEntry[];
    total: number;
    pageSize: number;
  }> {
    const params = new URLSearchParams({ page: String(query.page), pageSize: '30' });
    if (query.organizationId) params.set('organizationId', query.organizationId);
    if (query.action) params.set('action', query.action);
    const envelope = await apiRequestWithMeta<PlatformAuditEntry[]>(`/api/v1/platform/audit?${params.toString()}`);
    return {
      items: envelope.data,
      total: envelope.meta.pagination?.total ?? envelope.data.length,
      pageSize: envelope.meta.pagination?.pageSize ?? 30,
    };
  },

  modules: (organizationId: string) =>
    apiRequest<OrganizationModules>(`/api/v1/platform/organizations/${organizationId}/modules`),
  setModules: (organizationId: string, modules: string[]) =>
    apiRequest<OrganizationModules>(`/api/v1/platform/organizations/${organizationId}/modules`, {
      method: 'PUT',
      body: { modules },
    }),

  deleteOrganization: (organizationId: string, confirmSlug: string) =>
    apiRequest<void>(`/api/v1/platform/organizations/${organizationId}/delete`, {
      method: 'POST',
      body: { confirmSlug },
    }),
};

const user = (id: string, path = ''): string => `/api/v1/platform/users/${id}${path}`;

/** Account administration (platform administrators only; enforced by the API). */
export const platformUsersApi = {
  async list(query: Partial<Pick<ListPlatformUsersQuery, 'search' | 'status' | 'kind'>> & { page: number }): Promise<{
    items: PlatformUserSummary[];
    total: number;
    pageSize: number;
  }> {
    const params = new URLSearchParams({ page: String(query.page), pageSize: '20' });
    if (query.search) params.set('search', query.search);
    if (query.status) params.set('status', query.status);
    if (query.kind) params.set('kind', query.kind);
    const envelope = await apiRequestWithMeta<PlatformUserSummary[]>(`/api/v1/platform/users?${params.toString()}`);
    return {
      items: envelope.data,
      total: envelope.meta.pagination?.total ?? envelope.data.length,
      pageSize: envelope.meta.pagination?.pageSize ?? 20,
    };
  },
  detail: (id: string) => apiRequest<PlatformUserDetail>(user(id)),
  setStatus: (id: string, status: 'ACTIVE' | 'SUSPENDED') =>
    apiRequest<PlatformUserDetail>(user(id, '/status'), { method: 'PATCH', body: { status } }),
  setAdmin: (id: string, isPlatformAdmin: boolean) =>
    apiRequest<PlatformUserDetail>(user(id, '/admin'), { method: 'PATCH', body: { isPlatformAdmin } }),
  verifyEmail: (id: string) => apiRequest<PlatformUserDetail>(user(id, '/verify-email'), { method: 'POST' }),
  sendPasswordReset: (id: string) => apiRequest<void>(user(id, '/password-reset'), { method: 'POST' }),
  revokeSessions: (id: string) => apiRequest<PlatformUserDetail>(user(id, '/revoke-sessions'), { method: 'POST' }),
  resetMfa: (id: string) => apiRequest<PlatformUserDetail>(user(id, '/reset-mfa'), { method: 'POST' }),
  removeMembership: (id: string, organizationId: string) =>
    apiRequest<PlatformUserDetail>(user(id, `/memberships/${organizationId}`), { method: 'DELETE' }),
  remove: (id: string, confirmEmail: string, force: boolean) =>
    apiRequest<void>(user(id, '/delete'), { method: 'POST', body: { confirmEmail, force } }),
};
