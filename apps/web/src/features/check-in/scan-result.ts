/** The banner shown after a scan or a check-in by name. */
export interface Shown {
  tone: 'ok' | 'dup' | 'bad';
  title: string;
  detail: string;
}
