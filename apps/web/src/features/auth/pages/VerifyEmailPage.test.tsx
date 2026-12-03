import { cleanup, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { authApi } from '@/services/auth.api';
import VerifyEmailPage from './VerifyEmailPage';

vi.mock('@/services/auth.api', () => ({ authApi: { verifyEmail: vi.fn() } }));

describe('VerifyEmailPage', () => {
  afterEach(cleanup);

  // The link works once: a second request is refused and used to show a verified account as failed.
  it('spends the single-use link only once, even when React runs the effect twice', async () => {
    vi.mocked(authApi.verifyEmail)
      .mockResolvedValueOnce({ verified: true })
      .mockRejectedValue(new Error('invalid_token'));

    render(
      <StrictMode>
        <I18nProvider>
          <MemoryRouter initialEntries={['/verifier-email?token=abc']}>
            <VerifyEmailPage />
          </MemoryRouter>
        </I18nProvider>
      </StrictMode>,
    );

    expect(await screen.findByRole('status')).toBeDefined();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(authApi.verifyEmail).toHaveBeenCalledTimes(1);
  });
});
