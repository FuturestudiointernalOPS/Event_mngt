import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import WorkspaceDashboardPage from './WorkspaceDashboardPage';

vi.mock('@/services/staff-ops.api', () => ({ staffOpsApi: { overview: vi.fn(() => new Promise(() => {})) } }));

describe('WorkspaceDashboardPage', () => {
  afterEach(cleanup);

  it('greets the organisation by its own name', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider>
          <MemoryRouter>
            <Routes>
              <Route element={<Outlet context={{ context: { organization: { slug: 'tyoe', name: 'tyoe' } }, can: () => false }} />}>
                <Route path="/" element={<WorkspaceDashboardPage />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </I18nProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/^(Hello|Bonjour) tyoe$/);
  });
});
