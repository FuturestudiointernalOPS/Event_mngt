import { confirmAction } from '@/stores/feedback.store';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { outcomeKindSchema, type CreateOutcomeRequest, type OutcomeKind } from '@event-platform/shared';
import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { Pill, Section, Stat } from '@/components/ui/section';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { staffOpsApi } from '@/services/staff-ops.api';
import type { TranslationKey } from '@/lib/i18n';
import type { EventOutcomeOutletContext } from './outcomes-context';

const money = (cents: number, currency: string | null, locale: string): string =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: currency ?? 'EUR' }).format(cents / 100);

/** Results the village follows up after the event: funding, pilots, partnerships, mentorship. */
export default function OutcomesTab(): JSX.Element {
  const { slug, eventId, can } = useOutletContext<EventOutcomeOutletContext>();
  const { t, locale } = useI18n();
  const client = useQueryClient();
  const canManage = can('outcomes.manage');
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState<OutcomeKind>('FUNDING');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');

  const list = useQuery({ queryKey: ['outcomes', slug, eventId], queryFn: () => staffOpsApi.outcomes(slug, eventId) });
  const reload = (): void => void client.invalidateQueries({ queryKey: ['outcomes', slug, eventId] });

  const create = useMutation({
    mutationFn: (body: CreateOutcomeRequest) => staffOpsApi.createOutcome(slug, eventId, body),
    onSuccess: () => {
      setError(null);
      setTitle('');
      setAmount('');
      setNotes('');
      setDate('');
      reload();
    },
    onError: (e) => setError(errorMessage(e, t('common.error'))),
  });
  const remove = useMutation({
    mutationFn: (id: string) => staffOpsApi.deleteOutcome(slug, eventId, id),
    onSuccess: reload,
    onError: (e) => setError(errorMessage(e, t('common.error'))),
  });

  function submit(event: React.FormEvent): void {
    event.preventDefault();
    const cents = amount.trim() === '' ? null : Math.round(Number(amount.replace(',', '.')) * 100);
    create.mutate({
      kind,
      title,
      amountCents: cents !== null && Number.isFinite(cents) ? cents : null,
      currency: cents !== null ? currency : null,
      occurredOn: date || null,
      notes: notes || null,
    });
  }

  const label = (key: string): string => t(key as TranslationKey);

  if (list.isLoading) return <LoadingState label={t('common.loading')} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {list.data?.summary.map((entry) => (
          <Stat
            key={entry.kind}
            label={label(`kind.${entry.kind}`)}
            value={entry.count}
            hint={entry.amountCents > 0 ? money(entry.amountCents, 'EUR', locale) : undefined}
          />
        ))}
      </div>

      {canManage ? (
        <Section title={t('outcomes.add')}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
            <Field label={t('outcomes.kind')} htmlFor="outcome-kind">
              <Select id="outcome-kind" value={kind} onChange={(e) => setKind(e.target.value as OutcomeKind)}>
                {outcomeKindSchema.options.map((option) => (
                  <option key={option} value={option}>{label(`kind.${option}`)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t('outcomes.name')} htmlFor="outcome-title">
              <Input id="outcome-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field label={t('outcomes.amount')} htmlFor="outcome-amount">
              <Input id="outcome-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field label={t('outcomes.currency')} htmlFor="outcome-currency">
              <Input id="outcome-currency" maxLength={3} value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} />
            </Field>
            <Field label={t('outcomes.date')} htmlFor="outcome-date">
              <Input id="outcome-date" type="date" max="9999-12-31" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label={t('outcomes.notes')} htmlFor="outcome-notes">
              <Input id="outcome-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
            {error ? <p role="alert" className="text-sm font-medium text-danger sm:col-span-2">{error}</p> : null}
            <div className="sm:col-span-2">
              <Button type="submit" disabled={create.isPending || title.trim().length < 2}>{t('outcomes.save')}</Button>
            </div>
          </form>
        </Section>
      ) : null}

      <Section title={t('outcomes.title')}>
        {list.data && list.data.items.length === 0 ? <EmptyState title={t('outcomes.empty')} /> : null}
        <ul className="divide-y divide-line">
          {list.data?.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-brand-text">{item.title}</p>
                <p className="tnum text-xs text-muted">
                  {[item.profileName, item.occurredOn, item.notes].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {item.amountCents !== null ? (
                  <span className="tnum text-sm font-semibold">{money(item.amountCents, item.currency, locale)}</span>
                ) : null}
                <Pill tone="brand">{label(`kind.${item.kind}`)}</Pill>
                {canManage ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={remove.isPending}
                    onClick={() => { void confirmAction({ title: t('ux.confirm.title'), message: t('outcomes.deleteConfirm'), confirmLabel: t('outcomes.delete'), danger: true }).then((ok) => { if (ok) remove.mutate(item.id); }); }}
                  >
                    {t('outcomes.delete')}
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
