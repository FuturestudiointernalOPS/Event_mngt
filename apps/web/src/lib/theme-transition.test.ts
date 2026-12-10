import { afterEach, describe, expect, it, vi } from 'vitest';
import { runThemeTransition } from './theme-transition';

const origin = { x: 10, y: 10 };

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, 'startViewTransition');
  document.documentElement.classList.remove('theme-fade');
});

describe('runThemeTransition', () => {
  it('applies the change at once when reduced motion is requested', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const update = vi.fn();
    runThemeTransition(update, origin);
    expect(update).toHaveBeenCalledTimes(1);
    expect(document.documentElement.classList.contains('theme-fade')).toBe(false);
  });

  it('cross-fades through a class when View Transitions are unavailable', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const update = vi.fn();
    runThemeTransition(update, origin);
    expect(update).toHaveBeenCalledTimes(1);
    expect(document.documentElement.classList.contains('theme-fade')).toBe(true);
    vi.advanceTimersByTime(600);
    expect(document.documentElement.classList.contains('theme-fade')).toBe(false);
  });

  it('hands the change to the View Transitions API when present', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const update = vi.fn();
    const startViewTransition = vi.fn((callback: () => void) => {
      callback();
      return { ready: new Promise<void>(() => undefined) };
    });
    Object.defineProperty(document, 'startViewTransition', { value: startViewTransition, configurable: true });
    runThemeTransition(update, origin);
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);
  });
});
