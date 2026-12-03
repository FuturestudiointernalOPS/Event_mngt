import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { publicApi } from '@/services/public.api';
import type { Confirmation } from './components/RegistrationConfirmation';

/**
 * The registration this browser holds for an event: the one just sent, or the one its tokens
 * recognise when the page is opened again.
 */
export function useMyRegistration(eventSlug: string) {
  const client = useQueryClient();
  const key = ['my-registration', eventSlug];
  const query = useQuery({ queryKey: key, queryFn: () => publicApi.myRegistration(eventSlug), retry: false, staleTime: 0 });
  const [sent, setSent] = useState<Confirmation | null>(null);

  return {
    isLoading: query.isLoading,
    confirmation: sent ?? query.data?.registration ?? null,
    justSent: sent !== null,
    remember(confirmation: Confirmation): void {
      setSent(confirmation);
      client.setQueryData(key, { registration: confirmation });
    },
    async forget(): Promise<void> {
      await publicApi.forgetRegistration(eventSlug);
      client.setQueryData(key, { registration: null });
      setSent(null);
    },
  };
}
