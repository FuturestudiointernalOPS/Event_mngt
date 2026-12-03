import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { MoreList } from './MoreList';

describe('MoreList', () => {
  it('shows a few rows, opens more on request and folds back', () => {
    render(
      <I18nProvider>
        <MoreList step={2}>
          {[1, 2, 3, 4, 5].map((n) => (
            <li key={n}>row {n}</li>
          ))}
        </MoreList>
      </I18nProvider>,
    );
    expect(screen.queryByText('row 3')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /show more|voir plus/i }));
    expect(screen.getByText('row 4')).toBeInTheDocument();
    expect(screen.queryByText('row 5')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /show less|réduire/i }));
    expect(screen.queryByText('row 3')).toBeNull();
  });
});
