import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { FeedbackHost } from '@/components/ui/FeedbackHost';
import { createQueryClient } from '@/app/query-client';
import { bootstrapSession } from '@/services/auth.api';
import { I18nProvider } from './I18nProvider';

const queryClient = createQueryClient();

/**
 * Restores the session once on start. The access token is memory-only, so after a
 * reload the HttpOnly refresh cookie is exchanged for a new one.
 */
function SessionBootstrap({ children }: { children: ReactNode }): JSX.Element {
  useEffect(() => {
    void bootstrapSession();
  }, []);

  return <>{children}</>;
}

export function AppProviders({ children }: { children: ReactNode }): JSX.Element {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <SessionBootstrap>{children}</SessionBootstrap>
        <FeedbackHost />
      </I18nProvider>
    </QueryClientProvider>
  );
}
