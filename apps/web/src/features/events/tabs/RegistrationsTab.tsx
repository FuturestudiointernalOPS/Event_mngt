import { badgeDesignOf } from '../badge-design-of';
import { confirmAction } from '@/stores/feedback.store';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { Section } from '@/components/ui/section';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { eventAdminApi } from '@/services/event-admin.api';
import { BadgePanel } from '../components/BadgePanel';
import { CheckInButton } from '../components/CheckInButton';
import { RegistrationFiles } from '../components/RegistrationFiles';
import { RegistrationsTable } from '../components/RegistrationsTable';
import { fullName } from '../registration-table';
import type { EventOutletContext } from '../pages/EventLayout';

/** The people registered: search them, read their consent and badge, import or download. */
export default function RegistrationsTab(): JSX.Element {
  const { slug, eventId, event, can } = useOutletContext<EventOutletContext>();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canErase = can('registrations.erase');
  const canViewBadge = can('registrations.view_badges');
  const canManageBadge = can('registrations.manage_badges');

  const list = useQuery({
    queryKey: ['registrations', slug, eventId, search, page],
    queryFn: () => eventAdminApi.registrations(slug, eventId, { search: search || undefined, page }),
  });
  const detail = useQuery({
    queryKey: ['registration', slug, eventId, openId],
    queryFn: () => eventAdminApi.registration(slug, eventId, openId ?? ''),
    enabled: openId !== null,
  });

  const reload = (): void => {
    void queryClient.invalidateQueries({ queryKey: ['registrations', slug, eventId] });
    void queryClient.invalidateQueries({ queryKey: ['registration', slug, eventId] });
  };
  const erase = useMutation({
    mutationFn: (id: string) => eventAdminApi.erase(slug, eventId, id),
    onSuccess: () => { setError(null); setOpenId(null); reload(); },
    onError: (e) => setError(errorMessage(e, t('common.error'))),
  });

  // One column per question; a member who may not read the form still gets the people.
  const form = useQuery({
    queryKey: ['registration-form', slug, eventId],
    queryFn: () => eventAdminApi.registrationForm(slug, eventId),
    enabled: can('registrations.view_form'),
  });
  const fields = form.data?.fields ?? [];

  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize)) : 1;

  return (
    <Section
      title={t('event.tab.registrations')}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Input aria-label={t('common.search')} placeholder={t('common.search')} className="w-48" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <CheckInButton slug={slug} eventId={eventId} event={event} can={can} />
        </div>
      }
    >
      <div className="mb-4">
        <RegistrationFiles
          slug={slug}
          eventId={eventId}
          fileName={`${event.slug}-registrations`}
          fields={fields}
          filters={{ search: search || undefined }}
          can={can}
          onImported={reload}
        />
      </div>
      {error ? <p role="alert" className="mb-3 rounded-brand bg-danger-soft p-3 text-sm text-danger">{error}</p> : null}
      {list.isLoading ? <LoadingState label={t('common.loading')} /> : null}
      {list.data && list.data.items.length === 0 ? <EmptyState title={t('common.empty')} /> : null}

      {list.data && list.data.items.length > 0 ? (
        <RegistrationsTable
          rows={list.data.items}
          fields={fields}
          openId={openId}
          onToggle={(id) => setOpenId(openId === id ? null : id)}
          actions={(row) => (
            <>
              {canErase && !row.person.email.endsWith('@erased.invalid') ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={erase.isPending}
                  onClick={() => { void confirmAction({ title: t('ux.confirm.title'), message: t('reg.eraseConfirm'), confirmLabel: t('reg.erase'), danger: true }).then((ok) => { if (ok) erase.mutate(row.id); }); }}
                >
                  {t('reg.erase')}
                </Button>
              ) : null}
            </>
          )}
          detail={(row) => (
            <>
              {detail.data?.id === row.id && detail.data.consents.length > 0 ? (
                <dl className="grid gap-1 rounded-brand bg-brand-background p-3 text-xs sm:grid-cols-2">
                  {detail.data.consents.map((consent) => (
                    <div key={`${consent.key}-${consent.version}`}><dt className="font-medium">{t('reg.consent')} {consent.key} v{consent.version}</dt><dd>{new Date(consent.acceptedAt).toLocaleString()}</dd></div>
                  ))}
                </dl>
              ) : null}
              {row.status === 'APPROVED' && canViewBadge ? (
                <BadgePanel slug={slug} eventId={eventId} registrationId={row.id} canManage={canManageBadge} holder={{ name: fullName(row), eventName: event.name, category: row.category?.name ?? null, eventSlug: event.slug, design: badgeDesignOf(event) }} />
              ) : null}
            </>
          )}
        />
      ) : null}

      {totalPages > 1 ? (
        <div className="mt-4 flex items-center justify-between text-sm">
          <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</Button>
          <span>{page} / {totalPages}</span>
          <Button size="sm" variant="secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>›</Button>
        </div>
      ) : null}
    </Section>
  );
}
