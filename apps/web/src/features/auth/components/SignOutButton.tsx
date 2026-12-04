import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { paths } from '@/lib/paths';
import { authApi } from '@/services/auth.api';

/** Signs out and opens the sign-in page, so another account can be used. */
export function SignOutButton({ label, variant = 'ghost' }: { label?: string; variant?: 'ghost' | 'outline' }): JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const logout = useMutation({
    mutationFn: () => authApi.logout(),
    meta: { silent: true },
    onSettled: () => navigate(paths.login, { replace: true }),
  });
  return (
    <Button variant={variant} size="sm" onClick={() => logout.mutate()} disabled={logout.isPending}>
      {label ?? t('nav.signOut')}
    </Button>
  );
}
