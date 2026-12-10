import type { VisitPage } from '@event-platform/shared';
import { useEffect } from 'react';
import { randomId } from '@/lib/random-id';
import { visitsApi } from '@/services/visits.api';

const KEY = 'ep.visitor';

/** The same browser counts once, however often it comes back. */
export function visitorId(): string {
  try {
    const known = localStorage.getItem(KEY);
    if (known) return known;
    const created = randomId();
    localStorage.setItem(KEY, created);
    return created;
  } catch {
    return randomId();
  }
}

/** Tells the organiser this public page was opened. A failure never disturbs the visitor. */
export function useRecordVisit(eventSlug: string, page: VisitPage): void {
  useEffect(() => {
    if (!eventSlug) return;
    void visitsApi.record(eventSlug, { visitorId: visitorId(), page }).catch(() => undefined);
  }, [eventSlug, page]);
}
