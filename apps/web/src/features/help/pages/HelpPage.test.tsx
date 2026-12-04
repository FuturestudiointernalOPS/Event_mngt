import { render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes, matchRoutes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { router } from '@/app/router';
import { I18nProvider } from '@/app/providers/I18nProvider';
import HelpPage from './HelpPage';

describe('HelpPage', () => {
  it('only links to screens that exist, each step to a different one', () => {
    const context = { context: { organization: { slug: 'o' } }, can: () => true };
    render(
      <I18nProvider>
        <MemoryRouter>
          <Routes>
            <Route element={<Outlet context={context} />}>
              <Route path="/" element={<HelpPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </I18nProvider>,
    );
    const targets = screen.getAllByRole('link').map((link) => link.getAttribute('href') ?? '');
    expect(new Set(targets).size).toBe(targets.length);
    for (const target of targets) {
      expect(matchRoutes(router.routes, target)?.at(-1)?.route.path, target).not.toBe('*');
    }
  });
});
