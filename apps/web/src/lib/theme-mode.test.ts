import { beforeEach, describe, expect, it } from 'vitest';
import { applyMode, persistMode, resolveInitialMode } from './theme-mode';

describe('theme mode', () => {
  beforeEach(() => window.localStorage.clear());

  it('applies the mode to the document root', () => {
    applyMode('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    applyMode('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('restores the saved choice over the system preference', () => {
    persistMode('dark');
    expect(resolveInitialMode()).toBe('dark');
    persistMode('light');
    expect(resolveInitialMode()).toBe('light');
  });

  it('ignores an unknown saved value', () => {
    window.localStorage.setItem('ui-theme-mode', 'sepia');
    expect(['light', 'dark']).toContain(resolveInitialMode());
  });
});
