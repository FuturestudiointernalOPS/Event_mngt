import type { OrganizationReport } from '@event-platform/shared';
import type { ReactNode } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { NavIcon, type NavIconName } from '@/components/layout/nav-icons';
import { percent } from './dashboard-format';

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
  tint = 'primary',
  children,
}: {
  label: string;
  icon: NavIconName;
  tint?: 'primary' | 'accent';
  children: ReactNode;
}): JSX.Element {
  return (
    <div className="group flex flex-col justify-between rounded-xl bg-brand-surface p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</span>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105 ${
            tint === 'accent' ? 'bg-accent-soft text-accent-strong' : 'bg-surface-container text-brand-link'
          }`}
        >
          <NavIcon name={icon} />
        </span>
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

const BIG = 'tnum text-3xl font-bold tracking-tight text-brand-text';

/** The five headline indicators of the Stitch dashboard, from the portfolio report. */
export function DashboardKpis({ report }: { report: OrganizationReport }): JSX.Element {
  const { t } = useI18n();
  const { totals } = report;
  const approved = totals.registrations.byStatus.APPROVED;
  const pending = totals.registrations.byStatus.PENDING;
  const seated = report.events.reduce(
    (sum, event) => (event.capacity === null ? sum : sum + event.registrations.byStatus.APPROVED),
    0,
  );
  const gauge = totals.capacity === null ? null : percent(seated, totals.capacity);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <Card label={t('dash.kpi.registrations')} icon="team">
        <p className={BIG}>{totals.registrations.total.toLocaleString()}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Chip tone="success">{t('dash.kpi.confirmed', { n: approved })}</Chip>
          <span className="text-xs text-muted">{t('dash.kpi.pending', { n: pending })}</span>
        </div>
      </Card>

      <Card label={t('dash.kpi.badges')} icon="access">
        <p className={BIG}>{totals.badgesIssued.toLocaleString()}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Chip tone="brand">{t('dash.kpi.issuedPct', { n: Math.round(percent(totals.badgesIssued, approved)) })}</Chip>
          <span className="text-xs text-muted">
            {t('dash.kpi.waiting', { n: Math.max(0, approved - totals.badgesIssued) })}
          </span>
        </div>
      </Card>

      <Card label={t('dash.kpi.checkin')} icon="dashboard">
        <p className={BIG}>{percent(totals.checkedIn, approved)}%</p>
        <div className="mt-1">
          <Chip tone="success">{t('dash.kpi.present', { n: totals.checkedIn })}</Chip>
        </div>
      </Card>

      <Card label={t('dash.kpi.meetings')} icon="events">
        <p className={BIG}>{totals.meetings.toLocaleString()}</p>
        <div className="mt-1">
          <Chip tone="brand">{t('dash.kpi.accepted')}</Chip>
        </div>
      </Card>

      <Card label={t('dash.kpi.capacity')} icon="retention" tint="accent">
        {gauge === null ? (
          <p className="text-lg font-semibold text-muted">{t('dash.kpi.unlimited')}</p>
        ) : (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
              <span className={BIG}>{Math.round(gauge)}%</span>
              <span className="tnum text-xs text-muted">
                {seated.toLocaleString()} / {totals.capacity?.toLocaleString()}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
              <div className="h-full rounded-full bg-accent-strong transition-all duration-700" style={{ width: `${gauge}%` }} />
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
