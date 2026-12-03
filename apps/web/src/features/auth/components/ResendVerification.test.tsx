import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { authApi } from '@/services/auth.api';
import { ResendVerification } from './ResendVerification';

vi.mock('@/services/auth.api', () => ({ authApi: { resendVerification: vi.fn().mockResolvedValue({ accepted: true }) } }));

const button = /Renvoyer|Resend/;
const view = (email?: string) => render(<I18nProvider><ResendVerification email={email} /></I18nProvider>);

describe('ResendVerification', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('resends to the known address and confirms', async () => {
    view('new@example.com');

    fireEvent.click(screen.getByRole('button', { name: button }));

    expect(await screen.findByRole('status')).toBeDefined();
    expect(authApi.resendVerification).toHaveBeenCalledWith('new@example.com');
  });

  it('asks for the address when none is known', async () => {
    view();

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'typed@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: button }));

    expect(await screen.findByRole('status')).toBeDefined();
    expect(authApi.resendVerification).toHaveBeenCalledWith('typed@example.com');
  });
});
