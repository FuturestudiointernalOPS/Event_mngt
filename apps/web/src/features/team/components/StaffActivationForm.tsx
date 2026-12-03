import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { passwordSchema, type InvitationPreview } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';
import { errorMessage } from '@/lib/errors';
import { paths } from '@/lib/paths';
import { forgetInvitation } from '@/lib/pending-invitation';
import { authApi } from '@/services/auth.api';
import { teamApi } from '@/services/team.api';

/** A check-in agent's whole sign-up: choose a password, then straight to the scanner. */
export function StaffActivationForm({ token, preview }: { token: string; preview: InvitationPreview }): JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!passwordSchema.safeParse(password).success) return setError(t('team.passwordRule'));
    if (password !== confirmation) return setError(t('team.passwordMismatch'));
    setBusy(true);
    setError(null);
    try {
      const activated = await teamApi.activateStaff(token, password);
      forgetInvitation();
      const scanner = paths.scanner(activated.organizationSlug, activated.eventSlug);
      try {
        await authApi.login({ email: activated.email, password });
        navigate(scanner, { replace: true });
      } catch {
        // The account exists: signing in by hand leads to the same place.
        navigate(`${paths.login}?next=${encodeURIComponent(scanner)}`, { replace: true });
      }
    } catch (failure) {
      setError(errorMessage(failure, t('common.error')));
      setBusy(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={(e) => void submit(e)} noValidate>
      <p className="text-sm">{t('team.staffInvite', { organization: preview.organizationName, event: preview.eventName ?? '' })}</p>
      <p className="text-sm text-muted">{t('team.staffAccount', { email: preview.email })}</p>
      {/* Lets a password manager file the new password under the right address. */}
      <input type="email" autoComplete="username" value={preview.email} readOnly hidden />
      <Field label={t('team.newPassword')} htmlFor="new-password" hint={t('team.passwordRule')}>
        <PasswordInput id="new-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Field label={t('team.confirmPassword')} htmlFor="confirm-password">
        <PasswordInput id="confirm-password" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
      </Field>
      {error ? <p role="alert" className="text-sm font-medium text-danger">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={busy || !password || !confirmation}>
        {busy ? t('common.saving') : t('team.setPassword')}
      </Button>
    </form>
  );
}
