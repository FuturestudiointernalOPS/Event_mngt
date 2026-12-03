import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { RequireAuth } from '@/app/guards/RequireAuth';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { useSessionStore } from '@/stores/session.store';

function openScanner(roleKeys: string[]) {
  useSessionStore.setState({
    status: 'authenticated', sessionReady: true,
    user: { profileCompleted: false },
    memberships: roleKeys.map((roleKey) => ({ roleKey, organizationSlug: 'org' })),
  } as never);
  render(
    <I18nProvider>
      <MemoryRouter initialEntries={['/scanner']}>
        <Routes>
          <Route path="/scanner" element={<RequireAuth><p>scanner page</p></RequireAuth>} />
          <Route path="/mon-compte/faire-connaissance" element={<p>questions page</p>} />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe('a check-in agent', () => {
  afterEach(cleanup);

  it('goes to the scanner without the profile questions', () => {
    openScanner(['checkin_staff']);
    expect(screen.getByText('scanner page')).toBeDefined();
  });

  it.each([[[]], [['checkin_staff', 'organisation_admin']]])('does not spare anybody else (%j)', (roles) => {
    openScanner(roles as string[]);
    expect(screen.getByText('questions page')).toBeDefined();
  });
});
