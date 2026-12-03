export interface ListOption {
  value: string;
  label: string;
  disabled: boolean;
}

/** The next enabled option in a direction, staying on the current one at either end. */
export function step(options: ListOption[], from: number, direction: 1 | -1): number {
  for (let index = from + direction; index >= 0 && index < options.length; index += direction) {
    if (!options[index]?.disabled) return index;
  }
  return from;
}

export function edge(options: ListOption[], which: 'first' | 'last'): number {
  return which === 'first' ? step(options, -1, 1) : step(options, options.length, -1);
}

const plain = (text: string): string => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Type-ahead: the first enabled option starting with what was typed, accents ignored. */
export function findByPrefix(options: ListOption[], typed: string): number {
  const prefix = plain(typed);
  return prefix ? options.findIndex((option) => !option.disabled && plain(option.label).startsWith(prefix)) : -1;
}
