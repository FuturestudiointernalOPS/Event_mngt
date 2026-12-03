import { useQuery, useQueryClient } from '@tanstack/react-query';
import { uuidSchema } from '@event-platform/shared';
import { queryKeys } from '@/lib/query-keys';
import { eventsApi } from '@/services/events.api';

const cacheKey = (slug: string, ref: string): string => `ep.event-id:${slug}/${ref}`;

function remembered(slug: string, ref: string): string | null {
  try {
    return localStorage.getItem(cacheKey(slug, ref));
  } catch {
    return null;
  }
}

/**
 * The id behind the readable name found in an address. An id (old links) is returned as is.
 * The answer is remembered so the door scanner still opens without a connection.
 */
export function useEventId(slug: string, ref: string) {
  const queryClient = useQueryClient();
  const isId = uuidSchema.safeParse(ref).success;

  const lookup = useQuery({
    queryKey: ['event-ref', slug, ref],
    enabled: !isId && Boolean(ref),
    retry: false,
    networkMode: 'always',
    queryFn: async () => {
      try {
        const event = await eventsApi.detail(slug, ref);
        queryClient.setQueryData(queryKeys.event(slug, event.id), event);
        try {
          localStorage.setItem(cacheKey(slug, ref), event.id);
        } catch {
          // Private browsing: the scanner then needs the network to open.
        }
        return event.id;
      } catch (error) {
        const known = remembered(slug, ref);
        if (known && !navigator.onLine) return known;
        throw error;
      }
    },
  });

  return { eventId: isId ? ref : (lookup.data ?? ''), error: lookup.error, refetch: lookup.refetch };
}
