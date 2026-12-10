import { Children, useState, type ReactNode } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from './button';

/**
 * A list that opens a few rows at a time: "Show more" reveals the next ones, so a long
 * list never takes over the screen. Children are the `<li>` rows.
 */
export function MoreList({ children, className, step = 5 }: { children: ReactNode; className?: string; step?: number }): JSX.Element {
  const { t } = useI18n();
  const rows = Children.toArray(children);
  const [shown, setShown] = useState(step);
  const hidden = rows.length - shown;

  return (
    <>
      <ul className={className}>{rows.slice(0, shown)}</ul>
      {rows.length > step ? (
        <div className="flex justify-center gap-2 py-3">
          {hidden > 0 ? (
            <Button size="sm" variant="secondary" onClick={() => setShown(shown + step)}>
              {t('list.more', { n: hidden })}
            </Button>
          ) : null}
          {shown > step ? (
            <Button size="sm" variant="ghost" onClick={() => setShown(step)}>
              {t('list.less')}
            </Button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
