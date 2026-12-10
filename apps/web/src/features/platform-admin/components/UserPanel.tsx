import { MoreList } from '@/components/ui/MoreList';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PlatformUserDetail } from '@event-platform/shared';
import { useState } from 'react';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Pill, Section, toneForStatus } from '@/components/ui/section';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { errorMessage } from '@/lib/errors';
import { ApiRequestError } from '@/services/api-client';
import { platformUsersApi } from '@/services/platform.api';
import { useSessionStore } from '@/stores/session.store';

type Pending =
  | { kind: 'mfa' | 'suspend' | 'grantAdmin' | 'revokeAdmin' | 'delete' }
  | { kind: 'membership'; organizationId: string; name: string };

/** One account: who they are, what they belong to, and everything an administrator can do. */
export function UserPanel({ userId, onGone }: { userId: string; onGone: () => void }): JSX.Element {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();
  const me = useSessionStore((state) => state.user?.id);
  const [pending, setPending] = useState<Pending | null>(null);
  const [force, setForce] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({ queryKey: ['platform', 'user', userId], queryFn: () => platformUsersApi.detail(userId), retry: false });

  const close = (): void => { setPending(null); setForce(false); setError(null); };
  const done = (detail?: PlatformUserDetail): void => {
    if (detail) queryClient.setQueryData(['platform', 'user', userId], detail);
    void queryClient.invalidateQueries({ queryKey: ['platform', 'users'] });
    void queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
    close();
  };

  const run = useMutation({
    mutationFn: async (action: () => Promise<PlatformUserDetail | void>) => action(),
    onSuccess: (detail) => done(detail ?? undefined),
    onError: (e) => {
      if (e instanceof ApiRequestError && e.code === 'sole_administrator') setForce(true);
      setError(errorMessage(e, t('common.error')));
    },
  });

  if (query.isLoading) return <LoadingState label={t('common.loading')} />;
  if (query.isError || !query.data) {
    return <ErrorState title={t('common.error')} message={errorMessage(query.error, t('common.error'))} onRetry={() => void query.refetch()} retryLabel={t('common.retry')} />;
  }

  const u = query.data;
  const self = u.id === me;
  const go = (action: () => Promise<PlatformUserDetail | void>): void => { setNotice(null); run.mutate(action); };

  const confirm = ((): { title: string; message: string; label: string; act: () => Promise<PlatformUserDetail | void>; typeText?: string; danger: boolean } | null => {
    if (!pending) return null;
    const title = t('users.confirm.title');
    switch (pending.kind) {
      case 'mfa': return { title, message: t('users.confirm.mfa'), label: t('users.act.mfa'), act: () => platformUsersApi.resetMfa(u.id), danger: false };
      case 'suspend': return { title, message: t('users.confirm.suspend'), label: t('users.act.suspend'), act: () => platformUsersApi.setStatus(u.id, 'SUSPENDED'), danger: true };
      case 'grantAdmin': return { title, message: t('users.confirm.grantAdmin'), label: t('users.act.grantAdmin'), act: () => platformUsersApi.setAdmin(u.id, true), danger: false };
      case 'revokeAdmin': return { title, message: t('users.confirm.revokeAdmin'), label: t('users.act.revokeAdmin'), act: () => platformUsersApi.setAdmin(u.id, false), danger: true };
      case 'membership': return { title, message: `${pending.name} — ${t('users.confirm.remove')}`, label: t('users.detail.remove'), act: () => platformUsersApi.removeMembership(u.id, pending.organizationId), danger: true };
      case 'delete': return {
        title: t('users.act.delete'), message: force ? error ?? '' : t('users.confirm.delete'),
        label: force ? t('users.confirm.deleteForce') : t('users.act.delete'),
        act: async () => { await platformUsersApi.remove(u.id, u.email, force); onGone(); },
        typeText: u.email, danger: true,
      };
    }
  })();

  return (
    <div className="space-y-4">
      <Section title={u.displayName ?? u.email}>
        <div className="space-y-3 text-sm">
          <p className="break-all text-muted">{u.email}</p>
          <div className="flex flex-wrap gap-2">
            <Pill tone={toneForStatus(u.status)}>{u.status === 'PENDING_VERIFICATION' ? t('users.status.PENDING_VERIFICATION') : t(`status.${u.status}` as 'status.ACTIVE')}</Pill>
            {u.isPlatformAdmin ? <Pill tone="info">{t('users.admin')}</Pill> : null}
            {!u.emailVerified ? <Pill tone="warning">{t('users.unverified')}</Pill> : null}
          </div>
          <dl className="divide-y divide-line">
            <div className="flex justify-between py-2"><dt className="text-muted">{t('users.detail.sessions')}</dt><dd className="tnum font-medium">{u.activeSessions}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted">{t('users.detail.mfa')}</dt><dd className="font-medium">{u.mfaEnabled ? t('users.detail.mfaOn') : t('users.detail.mfaOff')}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted">{t('users.col.lastActive')}</dt><dd className="font-medium">{u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleString(locale) : t('users.never')}</dd></div>
          </dl>
        </div>
      </Section>

      <Section title={t('users.detail.memberships')}>
        {u.memberships.length === 0 ? <p className="text-sm text-muted">{t('users.detail.noMemberships')}</p> : (
          <MoreList className="divide-y divide-line">
            {u.memberships.map((m) => (
              <li key={m.organizationId} className="flex items-center justify-between gap-2 py-2.5">
                <span className="min-w-0 text-sm"><span className="block truncate font-medium text-brand-text">{m.organizationName}</span><span className="text-xs text-muted">{m.roleName}</span></span>
                <Button size="sm" variant="outline" onClick={() => setPending({ kind: 'membership', organizationId: m.organizationId, name: m.organizationName })}>{t('users.detail.remove')}</Button>
              </li>
            ))}
          </MoreList>
        )}
      </Section>

      <Section title={t('users.actions')}>
        {notice ? <p role="status" className="mb-3 rounded-brand bg-success-soft p-3 text-sm font-medium text-success">{notice}</p> : null}
        {!pending && error ? <p role="alert" className="mb-3 text-sm font-medium text-danger">{error}</p> : null}
        <div className="grid gap-2">
          {!u.emailVerified ? <Button variant="secondary" onClick={() => go(() => platformUsersApi.verifyEmail(u.id))}>{t('users.act.verify')}</Button> : null}
          <Button variant="outline" onClick={() => { setNotice(null); run.mutate(async () => { await platformUsersApi.sendPasswordReset(u.id); setNotice(t('users.act.resetDone')); }); }}>{t('users.act.reset')}</Button>
          <Button variant="outline" disabled={u.activeSessions === 0} onClick={() => go(() => platformUsersApi.revokeSessions(u.id))}>{t('users.act.signOut')}</Button>
          {u.mfaEnabled ? <Button variant="outline" onClick={() => setPending({ kind: 'mfa' })}>{t('users.act.mfa')}</Button> : null}
          {u.status === 'SUSPENDED'
            ? <Button variant="secondary" onClick={() => go(() => platformUsersApi.setStatus(u.id, 'ACTIVE'))}>{t('users.act.reactivate')}</Button>
            : <Button variant="outline" disabled={self} onClick={() => setPending({ kind: 'suspend' })}>{t('users.act.suspend')}</Button>}
          {u.isPlatformAdmin
            ? <Button variant="outline" disabled={self} onClick={() => setPending({ kind: 'revokeAdmin' })}>{t('users.act.revokeAdmin')}</Button>
            : <Button variant="outline" disabled={u.status !== 'ACTIVE'} onClick={() => setPending({ kind: 'grantAdmin' })}>{t('users.act.grantAdmin')}</Button>}
        </div>
      </Section>

      <Section title={t('users.dangerZone')}>
        <Button variant="danger" className="w-full" disabled={self} onClick={() => setPending({ kind: 'delete' })}>{t('users.act.delete')}</Button>
      </Section>

      {confirm ? (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.label}
          danger={confirm.danger}
          busy={run.isPending}
          error={force ? null : error}
          requireText={confirm.typeText}
          requireHint={t('users.confirm.typeEmail')}
          onConfirm={() => run.mutate(confirm.act)}
          onCancel={close}
        />
      ) : null}
    </div>
  );
}
