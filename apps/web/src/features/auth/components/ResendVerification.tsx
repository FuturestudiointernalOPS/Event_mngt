import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { ApiRequestError } from '@/services/api-client';
import { authApi } from '@/services/auth.api';

/** Asks for a new verification link. Without a known address, the person types it. */
export function ResendVerification({ email }: { email?: string }): JSX.Element {
  const { t } = useI18n();
  const [typed, setTyped] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setFailure(null);
    try {
      await authApi.resendVerification(email ?? typed);
      setSent(true);
    } catch (error) {
      setFailure(error instanceof ApiRequestError ? error.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <p role="status" className="text-sm text-brand-text">{t('auth.resendSent')}</p>;

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      {email === undefined ? (
        <Field label={t('auth.email')} htmlFor="resend-email">
          <Input id="resend-email" type="email" autoComplete="email" required value={typed} onChange={(event) => setTyped(event.target.value)} />
        </Field>
      ) : null}
      {failure ? <p role="alert" className="text-sm font-medium text-danger">{failure}</p> : null}
      <Button type="submit" variant="secondary" className="w-full" disabled={busy}>
        {t('auth.resend')}
      </Button>
    </form>
  );
}
