import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { ShareLinks } from './ShareLinks';

describe('ShareLinks', () => {
  it('says why the registration link is greyed out (regression: no explanation)', () => {
    render(
      <I18nProvider>
        <ShareLinks slug="expo" status="REGISTRATION_CLOSED" visibility="PUBLIC" registrationBlockers={['module', 'window']} />
      </I18nProvider>,
    );

    expect(screen.getByText(/not enabled for your organisation|n’est pas activée/i)).toBeInTheDocument();
    expect(screen.getByText(/registrations are closed|inscriptions sont fermées/i)).toBeInTheDocument();
  });
});
