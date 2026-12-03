import {
  API_PATHS,
  type AuthenticatedSession,
  type CurrentUserResponse,
  type LoginRequest,
  type MfaSetup,
  type MfaStatus,
  type RegisterRequest,
  type SessionSummary,
} from '@event-platform/shared';
import { useSessionStore } from '../stores/session.store';
import { apiRequest, refreshSession, whileUnreachable } from './api-client';

export const authApi = {
  async login(payload: LoginRequest): Promise<AuthenticatedSession> {
    const session = await apiRequest<AuthenticatedSession>(API_PATHS.auth.login, {
      method: 'POST',
      body: payload,
    });
    useSessionStore.getState().setSession(session);
    return session;
  },

  register(payload: RegisterRequest): Promise<{ accepted: true }> {
    return apiRequest<{ accepted: true }>(API_PATHS.auth.register, {
      method: 'POST',
      body: payload,
    });
  },

  async logout(): Promise<void> {
    try {
      await apiRequest<void>(API_PATHS.auth.logout, { method: 'POST' });
    } finally {
      useSessionStore.getState().clear();
    }
  },

  verifyEmail(token: string): Promise<{ verified: true }> {
    return apiRequest<{ verified: true }>(API_PATHS.auth.verifyEmail, {
      method: 'POST',
      body: { token },
    });
  },

  resendVerification(email: string): Promise<{ accepted: true }> {
    return apiRequest<{ accepted: true }>(API_PATHS.auth.resendVerification, {
      method: 'POST',
      body: { email },
    });
  },

  forgotPassword(email: string): Promise<{ accepted: true }> {
    return apiRequest<{ accepted: true }>(API_PATHS.auth.forgotPassword, {
      method: 'POST',
      body: { email },
    });
  },

  resetPassword(token: string, password: string): Promise<{ reset: true }> {
    return apiRequest<{ reset: true }>(API_PATHS.auth.resetPassword, {
      method: 'POST',
      body: { token, password },
    });
  },

  mfaStatus: () => apiRequest<MfaStatus>(API_PATHS.auth.mfa),
  mfaSetup: () => apiRequest<MfaSetup>(API_PATHS.auth.mfaSetup, { method: 'POST' }),
  mfaEnable: (code: string) =>
    apiRequest<{ recoveryCodes: string[] }>(API_PATHS.auth.mfaEnable, {
      method: 'POST',
      body: { code },
    }),
  mfaDisable: (code: string) =>
    apiRequest<void>(API_PATHS.auth.mfaDisable, { method: 'POST', body: { code } }),

  me(): Promise<CurrentUserResponse> {
    return apiRequest<CurrentUserResponse>(API_PATHS.auth.me);
  },

  sessions(): Promise<SessionSummary[]> {
    return apiRequest<SessionSummary[]>(API_PATHS.auth.sessions);
  },
};

/**
 * Called once on application start: the access token is memory-only, so a page
 * reload relies on the HttpOnly refresh cookie to restore the session silently.
 */
export async function bootstrapSession(): Promise<void> {
  try {
    const refreshed = await refreshSession();

    if (!refreshed) {
      return;
    }

    try {
      // The API may be restarting, or its database connection dropped: that is not a sign-out.
      const current = await whileUnreachable(() => authApi.me());
      useSessionStore.getState().setUser(current.user, current.memberships);
    } catch {
      useSessionStore.getState().clear();
    }
  } finally {
    useSessionStore.getState().markReady();
  }
}
