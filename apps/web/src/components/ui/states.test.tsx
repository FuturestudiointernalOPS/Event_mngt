import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LoadingState } from './states';

describe('LoadingState', () => {
  afterEach(cleanup);

  it('shows a turning wheel in the middle of the screen and says what is happening', () => {
    render(<div><LoadingState label="Loading events" /></div>);

    const status = screen.getByRole('status');
    expect(status.parentElement).toBe(document.body);
    expect(status.className).toMatch(/fixed inset-0 .*items-center justify-center/);

    expect(screen.getByRole('status').textContent).toBe('Loading events');
    expect(screen.getByTestId('spinner').className).toContain('animate-spin');
  });
});
