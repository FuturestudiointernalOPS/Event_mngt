import type {
  CreatePlatformOrganizationRequest,
  PlatformAccess,
  PlatformAuditEntry,
  PlatformDashboard,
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
};
