import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { useSessionStore } from '@/stores/session.store';
import { RequireAuth } from './RequireAuth';

function visit(profileCompleted: boolean) {
  useSessionStore.setState({ sessionReady: true, status: 'authenticated', user: { id: 'u', email: 'a@b.co', displayName: null, isPlatformAdmin: false, profileCompleted } });
  render(
    <I18nProvider>
      <MemoryRouter initialEntries={['/organisation/tyoe']}>
        <Routes>
          <Route path="/organisation/:slug" element={<RequireAuth><p>workspace</p></RequireAuth>} />
          <Route path="/mon-compte/faire-connaissance" element={<p>questions</p>} />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe('RequireAuth', () => {
  afterEach(cleanup);

  it('asks a new account to introduce itself first', () => {
    visit(false);
    expect(screen.getByText('questions')).toBeDefined();
  });

  it('lets a described account straight through', () => {
    visit(true);
    expect(screen.getByText('workspace')).toBeDefined();
  });
});
