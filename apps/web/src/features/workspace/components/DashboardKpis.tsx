import { paths } from '@/lib/paths';
import type { OrganizationReport } from '@event-platform/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { NavIcon, type NavIconName } from '@/components/layout/nav-icons';
import { percent, registrationsTarget } from './dashboard-format';

function Chip({ tone, children }: { tone: 'success' | 'brand' | 'plain'; children: ReactNode }): JSX.Element {
  const classes = {
    success: 'bg-success-soft text-success',
    brand: 'bg-surface-container text-brand-link',
    plain: '',
  }[tone];
  return (
    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold ${classes}`}>
      {children}
    </span>
  );
}

function Card({
  label,
  icon,
  to,
  children,
}: {
  label: string;
  icon: NavIconName;
  to: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <Link
      to={to}
      className="group flex flex-col justify-between rounded-card border border-transparent bg-brand-surface p-4 shadow-sm transition duration-150 hover:border-line-strong hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/50"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</span>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-container text-brand-link transition-transform group-hover:scale-105">
          <NavIcon name={icon} />
        </span>
      </div>
      <div className="mt-4">{children}</div>
    </Link>
  );
}

const BIG = 'tnum text-3xl font-bold tracking-tight text-brand-text';

/** The headline indicators of the dashboard, from the portfolio report. */
export function DashboardKpis({ report, slug }: { report: OrganizationReport; slug: string }): JSX.Element {
  const { t } = useI18n();
  const { totals } = report;
  const registrations = registrationsTarget(report, slug);
  const approved = totals.registrations.byStatus.APPROVED;
  const pending = totals.registrations.byStatus.PENDING;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card label={t('dash.kpi.registrations')} icon="team" to={registrations}>
        <p className={BIG}>{totals.registrations.total.toLocaleString()}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Chip tone="success">{t('dash.kpi.confirmed', { n: approved })}</Chip>
          <span className="text-xs text-muted">{t('dash.kpi.pending', { n: pending })}</span>
        </div>
      </Card>

      <Card label={t('dash.kpi.badges')} icon="access" to={registrations}>
        <p className={BIG}>{totals.badgesIssued.toLocaleString()}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Chip tone="brand">{t('dash.kpi.issuedPct', { n: Math.round(percent(totals.badgesIssued, approved)) })}</Chip>
          <span className="text-xs text-muted">
            {t('dash.kpi.waiting', { n: Math.max(0, approved - totals.badgesIssued) })}
          </span>
        </div>
      </Card>

      <Card label={t('dash.kpi.meetings')} icon="events" to={paths.events(slug)}>
        <p className={BIG}>{totals.meetings.toLocaleString()}</p>
        <div className="mt-1">
          <Chip tone="brand">{t('dash.kpi.accepted')}</Chip>
        </div>
      </Card>
    </div>
  );
}
