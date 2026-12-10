import { useState } from 'react';
import type { CheckInCandidate } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { errorMessage } from '@/lib/errors';
import { staffOpsApi } from '@/services/staff-ops.api';
import type { Shown } from '../scan-result';

interface Props {
  slug: string;
  eventId: string;
  online: boolean;
  onResult: (result: Shown) => void;
}

/** Staff check-in by name: the registration identifies the badge, never a raw token. */
export function ManualCheckIn({ slug, eventId, online, onResult }: Props): JSX.Element {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<CheckInCandidate[]>([]);

  const fail = (error: unknown): void => onResult({ tone: 'bad', title: errorMessage(error, t('common.error')), detail: '' });

  async function search(): Promise<void> {
    try {
      setMatches(await staffOpsApi.searchCheckInCandidates(slug, eventId, query));
    } catch (error) {
      fail(error);
    }
  }

  async function checkInByName(registrationId: string): Promise<void> {
    try {
      const checkIn = await staffOpsApi.recordCheckIn(slug, eventId, {
        registrationId,
        scannedAt: new Date().toISOString(),
      });
      onResult(
        checkIn.duplicate
          ? { tone: 'dup', title: t('checkin.already', { name: checkIn.participant.displayName }), detail: '' }
          : { tone: 'ok', title: t('checkin.welcome', { name: checkIn.participant.displayName }), detail: checkIn.participant.category ?? '' },
      );
      await search();
    } catch (error) {
      fail(error);
    }
  }

  return (
    <section className="rounded-card border border-line bg-brand-surface p-4">
      <h2 className="text-sm font-semibold">{t('checkin.manual')}</h2>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); void search(); }}>
        <Input aria-label={t('common.search')} placeholder={t('checkin.searchHint')} value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button type="submit" disabled={!online || query.trim().length < 2}>{t('common.search')}</Button>
      </form>
      <ul className="mt-3 divide-y divide-line">
        {matches.map((match) => (
          <li key={match.registrationId} className="flex items-center justify-between gap-2 py-2 text-sm">
            <span>
              {match.firstName} {match.lastName}
              <br />
              <span className="text-xs text-muted">
                {[match.organizationName, match.category].filter(Boolean).join(' · ')}
              </span>
            </span>
            <span className="flex items-center gap-2">
              {match.checkedIn ? <span className="text-xs font-semibold text-success">{t('checkin.alreadyIn')}</span> : null}
              <Button size="sm" disabled={!online} onClick={() => void checkInByName(match.registrationId)}>
                {t('checkin.checkIn')}
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
