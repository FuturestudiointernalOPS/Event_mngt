import { paths } from '@/lib/paths';
import { useCallback, useEffect, useState } from 'react';
import { Button, TextLink } from '@/components/ui/button';
import { useParams } from 'react-router-dom';
import type { BadgeLookup, CheckInCandidate, SyncScanResult } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Input } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { ApiRequestError } from '@/services/api-client';
import { staffOpsApi } from '@/services/staff-ops.api';
import { useEventId } from '@/features/events/use-event-id';
import { BadgeHolder } from '../components/BadgeHolder';
import { QrScanner } from '../components/QrScanner';
import {
  createScan,
  enqueueScan,
  listPendingScans,
  markSynced,
  type QueuedScan,
} from '../offline/scan-queue';

interface Shown {
  tone: 'ok' | 'dup' | 'bad';
  title: string;
  detail: string;
}

/**
 * Mobile-first check-in.
 *
 * The badge token is opaque on purpose: it is hashed on the server and never distributed,
 * so the device cannot decide by itself whether a scan is valid. Every scan is written to
 * IndexedDB before any network attempt and the server is the only authority; the queue
 * therefore survives a reload, a lost connection or a closed browser.
 */
export default function CheckInPage(): JSX.Element {
  const { slug = '', eventRef = '' } = useParams<{ slug: string; eventRef: string }>();
  const { eventId } = useEventId(slug, eventRef);
  const { t } = useI18n();
  const [online, setOnline] = useState(navigator.onLine);
  const [pending, setPending] = useState<QueuedScan[]>([]);
  const [shown, setShown] = useState<Shown | null>(null);
  const [scanning, setScanning] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<CheckInCandidate[]>([]);
  const [holder, setHolder] = useState<BadgeLookup | null>(null);
  const [code, setCode] = useState('');

  const refreshPending = useCallback(
    async () => setPending(await listPendingScans(eventId)),
    [eventId],
  );

  const showResult = useCallback(
    (result: SyncScanResult): void => {
      const name = result.participant?.displayName ?? '';
      const value: Shown =
        result.status === 'created'
          ? { tone: 'ok', title: t('checkin.welcome', { name }), detail: result.participant?.category ?? '' }
          : result.status === 'duplicate'
            ? { tone: 'dup', title: t('checkin.already', { name }), detail: '' }
            : { tone: 'bad', title: t('checkin.invalid'), detail: result.code ?? '' };
      setShown(value);
      navigator.vibrate?.(value.tone === 'ok' ? 60 : [80, 60, 80]);
    },
    [t],
  );

  const syncNow = useCallback(async () => {
    const queue = await listPendingScans(eventId);
    if (queue.length === 0 || !navigator.onLine) {
      return;
    }
    setSyncing(true);
    try {
      const response = await staffOpsApi.syncCheckIns(slug, eventId, {
        scans: queue.map((scan) => ({
          scanId: scan.id,
          badgeToken: scan.badgeToken,
          scannedAt: scan.scannedAt,
        })),
      });
      const last = response.results[response.results.length - 1];
      if (last) {
        showResult(last);
        // Who and which event: also tells where to send someone holding another event's badge.
        const scanned = queue.find((scan) => scan.id === last.scanId);
        if (scanned) {
          setHolder(await staffOpsApi.lookupBadge(slug, scanned.badgeToken).catch(() => null));
        }
      }
      await markSynced(queue);
    } catch {
      /* stays queued; the next reconnect retries and the server de-duplicates */
    } finally {
      setSyncing(false);
      await refreshPending();
    }
  }, [eventId, slug, refreshPending, showResult]);

  useEffect(() => {
    void refreshPending();
  }, [refreshPending]);

  useEffect(() => {
    const up = (): void => { setOnline(true); void syncNow(); };
    const down = (): void => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, [syncNow]);

  async function handleCode(code: string): Promise<void> {
    setHolder(null);
    await enqueueScan(createScan(eventId, code)); // durable first
    await refreshPending();
    setShown({ tone: 'ok', title: t('checkin.queued'), detail: '' });
    if (navigator.onLine) {
      await syncNow();
    }
  }

  async function search(): Promise<void> {
    try {
      setMatches(await staffOpsApi.searchCheckInCandidates(slug, eventId, query));
    } catch (error) {
      setShown({
        tone: 'bad',
        title: error instanceof ApiRequestError ? error.message : t('common.error'),
        detail: '',
      });
    }
  }

  /** Staff check-in by name: the registration identifies the badge, never a raw token. */
  async function manual(registrationId: string): Promise<void> {
    try {
      const checkIn = await staffOpsApi.recordCheckIn(slug, eventId, {
        registrationId,
        scannedAt: new Date().toISOString(),
      });
      const value: Shown = checkIn.duplicate
        ? { tone: 'dup', title: t('checkin.already', { name: checkIn.participant.displayName }), detail: '' }
        : { tone: 'ok', title: t('checkin.welcome', { name: checkIn.participant.displayName }), detail: checkIn.participant.category ?? '' };
      setShown(value);
      navigator.vibrate?.(value.tone === 'ok' ? 60 : [80, 60, 80]);
      await search();
    } catch (error) {
      setShown({
        tone: 'bad',
        title: error instanceof ApiRequestError ? error.message : t('common.error'),
        detail: '',
      });
    }
  }

  return (
    <div className="min-h-screen bg-night">
    <div className="mx-auto max-w-md space-y-4 p-4">
      <div className="flex items-center justify-between text-white">
        <h1 className="text-2xl font-bold">{t('checkin.title')}</h1>
        <TextLink to={paths.eventDoor(slug, eventRef)} className="text-sm text-white">{t('common.back')}</TextLink>
      </div>

      <p role="status" className={cn('rounded-brand p-2 text-center text-sm font-medium', online ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning-text')}>
        {online ? t('checkin.online') : t('checkin.offline')} · {pending.length}
      </p>

      <QrScanner active={scanning} onCode={(code) => void handleCode(code)} />
      <Button variant="accent" className="w-full" onClick={() => setScanning(!scanning)}>
        {scanning ? t('checkin.pause') : t('checkin.resume')}
      </Button>

      {shown ? (
        <div
          role="status"
          aria-live="assertive"
          className={cn('rounded-card p-5 text-center text-lg font-semibold shadow-[var(--shadow-pop)]', shown.tone === 'ok' && 'bg-[#11663f] text-white', shown.tone === 'dup' && 'bg-[#ffb547] text-[#2a1b2e]', shown.tone === 'bad' && 'bg-[#b3261e] text-white')}
        >
          <p>{shown.title}</p>
          {shown.detail ? <p className="text-sm font-normal opacity-90">{shown.detail}</p> : null}
        </div>
      ) : null}

      {holder ? <BadgeHolder lookup={holder} eventId={eventId} /> : null}

      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const value = code.trim(); setCode(''); if (value) void handleCode(value); }}>
        <Input aria-label={t('checkin.code')} placeholder={t('checkin.code')} value={code} onChange={(e) => setCode(e.target.value)} />
        <Button type="submit" variant="secondary" disabled={!code.trim()}>{t('checkin.verify')}</Button>
      </form>

      <section className="rounded-card border border-line bg-brand-surface p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">{t('checkin.queue')} ({pending.length})</h2>
          <Button size="sm" variant="secondary" disabled={!online || syncing || pending.length === 0} onClick={() => void syncNow()}>
            {syncing ? t('common.saving') : t('checkin.sync')}
          </Button>
        </div>
        {pending.length === 0 ? <p className="mt-2 text-xs text-muted">{t('checkin.empty')}</p> : null}
      </section>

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
                <Button size="sm" disabled={!online} onClick={() => void manual(match.registrationId)}>
                  {t('checkin.checkIn')}
                </Button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
    </div>
  );
}
