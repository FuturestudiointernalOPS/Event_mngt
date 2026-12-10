import { ALWAYS_ON_MODULE_KEYS, MODULE_KEYS, resolveDependencies } from '@event-platform/shared';

const needs = (key: string): string[] =>
  resolveDependencies(key).filter((k) => !ALWAYS_ON_MODULE_KEYS.includes(k));

/**
 * Enabling a module also enables what it requires; disabling one also disables what relies
 * on it, so the administrator never meets a dependency error.
 */
export function toggleModule(selected: string[], key: string): string[] {
  const next = selected.includes(key)
    ? selected.filter((entry) => entry !== key && !needs(entry).includes(key))
    : [...selected, ...needs(key), key];
  return MODULE_KEYS.filter((entry) => next.includes(entry));
}
