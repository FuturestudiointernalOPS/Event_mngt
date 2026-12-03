import { paths } from '@/lib/paths';
import { useI18n } from '@/app/providers/I18nProvider';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { LinkButton } from '@/components/ui/button';
import { PublicLayout } from '../components/PublicLayout';

const STEPS = [1, 2, 3, 4] as const;

/** Front door of the platform: what it does, and where each kind of visitor goes next. */
export default function HomePage(): JSX.Element {
  const { t } = useI18n();
  return (
    <ThemeProvider value={null}>
      <PublicLayout>
        <section className="mx-auto max-w-6xl px-4 py-6 md:px-6">
          <div className="flex flex-wrap items-center gap-12 rounded-hero bg-peach px-6 py-14 md:px-12">
            <div className="flex min-w-0 flex-[1_1_26rem] flex-col gap-6">
              <h1 className="text-4xl font-bold leading-tight tracking-tight text-brand-text md:text-6xl">{t('site.home.title')}</h1>
              <p className="max-w-xl text-lg text-muted">{t('site.home.lead')}</p>
              <div className="flex flex-wrap gap-3">
                <LinkButton to={paths.createAccount} size="lg">{t('site.home.organise')}</LinkButton>
                <LinkButton to={paths.signUps} size="lg" variant="outline">{t('signup.cta')}</LinkButton>
              </div>
              <p className="text-sm text-muted">{t('site.home.noAccount')}</p>
            </div>
            <div aria-label={t('site.home.badgeExample')} role="img" className="mx-auto w-full max-w-xs rotate-3 overflow-hidden rounded-hero bg-brand-surface shadow-[var(--shadow-pop)]">
              <div className="bg-brand-primary p-6 text-on-primary">
                <p className="text-sm">{t('site.home.badgeExample')}</p>
                <p className="mt-1 font-display text-3xl font-bold">{t('site.home.badgeEvent')}</p>
              </div>
              <div className="border-b-2 border-dashed border-line-strong p-6">
                <p className="text-xl font-semibold text-brand-text">{t('site.home.badgeName')}</p>
                <p className="text-muted">{t('site.home.badgeRole')}</p>
                <p className="mt-4 inline-block rounded-full bg-success-soft px-3 py-1 text-sm font-semibold text-success">{t('site.home.badgeConfirmed')}</p>
              </div>
              <p className="px-6 py-4 text-sm text-muted">{t('site.home.badgeHint')}</p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl space-y-8 px-4 py-14 md:px-6">
          <h2 className="text-3xl font-bold text-brand-text">{t('site.home.stepsTitle')}</h2>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => (
              <li key={step} className="rounded-card border border-line bg-brand-surface p-6">
                <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft font-display font-bold text-brand-link">{step}</span>
                <h3 className="mt-4 text-lg font-semibold text-brand-text">{t(`site.home.step${step}`)}</h3>
                <p className="mt-1 text-muted">{t(`site.home.step${step}Body`)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 md:px-6">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-hero bg-night p-10 text-white">
            <div>
              <h2 className="text-3xl font-bold">{t('site.home.ctaTitle')}</h2>
              <p className="mt-2 text-night-text">{t('site.home.ctaBody')}</p>
            </div>
            <LinkButton to={paths.createAccount} size="lg" variant="accent">{t('site.nav.createSpace')}</LinkButton>
          </div>
        </section>
      </PublicLayout>
    </ThemeProvider>
  );
}
