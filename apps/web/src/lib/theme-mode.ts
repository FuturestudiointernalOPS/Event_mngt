/** Light / dark appearance of the interface (independent of the tenant brand colours). */
export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'ui-theme-mode';

export function systemMode(): ThemeMode {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/** The saved choice, else the operating-system preference. */
export function resolveInitialMode(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Storage can be blocked (private window); the system preference is the fallback.
  }
  return systemMode();
}

export function persistMode(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Not persisting is acceptable: the choice still applies for this visit.
  }
}

export function applyMode(mode: ThemeMode): void {
  const root = document.documentElement;
  root.dataset.theme = mode;
  root.style.colorScheme = mode;
}
