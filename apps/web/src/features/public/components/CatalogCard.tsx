import { paths } from '@/lib/paths';
import type { PublicCatalogItem } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { TextLink } from '@/components/ui/button';

/** One event of the catalogue, laid out like a ticket: date stub, then the details. */
export function CatalogCard({ item }: { item: PublicCatalogItem }): JSX.Element {
  const { t, locale } = useI18n();
  const part = (options: Intl.DateTimeFormatOptions): string =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: item.timeZone }).format(new Date(item.startsAt));

  return (
    <li className="flex flex-col rounded-card border border-line bg-brand-surface shadow-[var(--shadow-card)]">
      <div className="flex gap-4 border-b-2 border-dashed border-line p-5">
        <div className="flex h-18 w-16 shrink-0 flex-col items-center justify-center rounded-brand bg-brand-primary text-on-primary">
          <span className="font-display text-2xl font-bold leading-none">{part({ day: '2-digit' })}</span>
          <span className="text-xs">{part({ month: 'short' })}</span>
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-snug text-brand-text">{item.name}</h2>
          <p className="text-sm text-muted">{item.organizationName}</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-3 p-5">
        <p className="text-sm">
          {[item.venueName, t(`ux.format.${item.format}`)].filter(Boolean).join(' · ')}
        </p>
        <TextLink to={paths.publicEvent(item.slug)}>{t('site.catalog.view')}</TextLink>
      </div>
    </li>
  );
}
