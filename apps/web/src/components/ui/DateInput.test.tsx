import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { DateInput } from './DateInput';

function Example({ type }: { type: 'date' | 'datetime-local' }): JSX.Element {
  const [value, setValue] = useState(type === 'date' ? '2027-03-12' : '2027-03-12T09:00');
  return (
    <I18nProvider>
      <DateInput type={type} aria-label="When" min="2027-03-10" value={value} onChange={(event) => setValue(event.target.value)} />
      <output>{value}</output>
    </I18nProvider>
  );
}

const day = (value: string): HTMLElement => document.querySelector<HTMLElement>(`[data-day="${value}"]`)!;
const open = (): boolean => fireEvent.click(screen.getByRole('button', { name: 'When' }));

describe('DateInput', () => {
  afterEach(cleanup);

  it('reports the chosen day through onChange and closes', () => {
    render(<Example type="date" />);
    open();
    fireEvent.click(day('2027-03-20'));

    expect(screen.getByRole('status')).toHaveTextContent('2027-03-20');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('ignores a day before the minimum', () => {
    render(<Example type="date" />);
    open();
    fireEvent.click(day('2027-03-09'));

    expect(screen.getByRole('status')).toHaveTextContent('2027-03-12');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('keeps the hour when the day changes', () => {
    render(<Example type="datetime-local" />);
    open();
    fireEvent.click(day('2027-03-15'));

    expect(screen.getByRole('status')).toHaveTextContent('2027-03-15T09:00');
  });

  it('moves with the arrows and closes on Escape', () => {
    render(<Example type="date" />);
    open();
    fireEvent.keyDown(day('2027-03-12'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(day('2027-03-19'));

    fireEvent.keyDown(day('2027-03-19'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
