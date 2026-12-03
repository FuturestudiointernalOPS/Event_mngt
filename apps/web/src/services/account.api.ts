import { API_PATHS, type AccountProfile, type UpdateAccountProfileRequest } from '@event-platform/shared';
import { apiRequest } from './api-client';

export const accountApi = {
  profile: () => apiRequest<AccountProfile>(API_PATHS.auth.profile),
  saveProfile: (body: UpdateAccountProfileRequest) =>
    apiRequest<AccountProfile>(API_PATHS.auth.profile, { method: 'PUT', body }),
};
