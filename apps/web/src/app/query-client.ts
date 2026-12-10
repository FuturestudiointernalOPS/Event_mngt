import { MutationCache, QueryClient } from '@tanstack/react-query';
import { translateNow } from '@/lib/translate-now';
import { notify } from '@/stores/feedback.store';

declare module '@tanstack/react-query' {
  interface Register {
    /** `silent` for actions whose result is obvious or announced by the screen itself. */
    mutationMeta: { silent?: boolean };
  }
}

/** Every successful change says so, without each screen having to remember to. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    mutationCache: new MutationCache({
      onSuccess: (_data, _variables, _context, mutation) => {
        if (!mutation.meta?.silent) notify(translateNow('ux.done'));
      },
    }),
    defaultOptions: {
      queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false },
    },
  });
}
