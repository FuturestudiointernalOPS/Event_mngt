import { paths } from '@/lib/paths';
import { useOutletContext } from 'react-router-dom';
import { CAPABILITY_KEYS } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import type { WorkspaceOutletContext } from '@/components/layout/WorkspaceShell';
import { TextLink } from '@/components/ui/button';
import { PageHeader, Section } from '@/components/ui/section';

const QUESTIONS = ['offline', 'account'] as const;

/** First steps and the questions organisers ask; only links the member is allowed to follow. */
export default function HelpPage(): JSX.Element {
  const { t } = useI18n();
  const { context, can } = useOutletContext<WorkspaceOutletContext>();
  const { slug } = context.organization;

  const steps = [
    { to: `${paths.settings(slug)}/apparence`, label: t('help.step.brand'), show: can(CAPABILITY_KEYS.organizationManageBranding) },
    { to: paths.newEvent(slug), label: t('help.step.event'), show: can(CAPABILITY_KEYS.eventsCreate) },
    // The form and the door staff are both set up inside an event: one step, one link.
    { to: paths.events(slug), label: t('help.step.form'), show: can(CAPABILITY_KEYS.eventsView) },
    { to: `${paths.settings(slug)}/acces`, label: t('help.step.team'), show: can(CAPABILITY_KEYS.organizationViewMembers) },
  ].filter((step) => step.show);

  return (
    <div className="space-y-6">
      <PageHeader title={t('help.title')} subtitle={t('help.subtitle')} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Section title={t('help.steps')}>
          <ol className="list-decimal space-y-3 pl-5">
            {steps.map((step) => (
              <li key={step.to}>
                <TextLink to={step.to}>{step.label}</TextLink>
              </li>
            ))}
          </ol>
        </Section>
        <Section title={t('help.questions')}>
          <div className="space-y-3">
            {QUESTIONS.map((key) => (
              <details key={key} className="rounded-brand bg-brand-background p-4">
                <summary className="cursor-pointer font-semibold">{t(`help.q.${key}`)}</summary>
                <p className="mt-2 text-muted">{t(`help.a.${key}`)}</p>
              </details>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
