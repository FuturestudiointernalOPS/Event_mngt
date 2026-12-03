import { resolveInitialLocale, translate, type TranslationKey } from './i18n';

/** For code that runs outside React (query cache callbacks). */
export function translateNow(key: TranslationKey): string {
  return translate(resolveInitialLocale(), key);
}
