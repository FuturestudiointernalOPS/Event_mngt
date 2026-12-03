import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Select } from './Select';

function Example(): JSX.Element {
  const [value, setValue] = useState('');
  return (
    <>
      <label htmlFor="category">Category</label>
      <Select id="category" value={value} onChange={(event) => setValue(event.target.value)}>
        <option value="">All</option>
        <option value="visitor">Visitor</option>
        <option value="investor">Investor</option>
      </Select>
      <output>{value}</output>
    </>
  );
}

describe('Select', () => {
  afterEach(cleanup);

  it('opens its own list and reports the choice through onChange', () => {
    render(<Example />);
    const control = screen.getByRole('combobox', { name: 'Category' });
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(control);
    fireEvent.click(screen.getByRole('option', { name: 'Visitor' }));

    expect(screen.getByRole('status')).toHaveTextContent('visitor');
    expect(control).toHaveTextContent('Visitor');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('can be used with the keyboard alone', () => {
    render(<Example />);
    const control = screen.getByRole('combobox', { name: 'Category' });

    fireEvent.keyDown(control, { key: 'ArrowDown' });
    fireEvent.keyDown(control, { key: 'End' });
    fireEvent.keyDown(control, { key: 'Enter' });

    expect(screen.getByRole('status')).toHaveTextContent('investor');
  });

  it('closes on Escape without changing the value', () => {
    render(<Example />);
    const control = screen.getByRole('combobox', { name: 'Category' });

    fireEvent.click(control);
    fireEvent.keyDown(control, { key: 'ArrowDown' });
    fireEvent.keyDown(control, { key: 'Escape' });

    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });
});
