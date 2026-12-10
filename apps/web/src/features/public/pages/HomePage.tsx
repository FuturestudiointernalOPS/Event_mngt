import { paths } from '@/lib/paths';
import { useMySpace } from '@/features/auth/landing';
import { useI18n } from '@/app/providers/I18nProvider';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { LinkButton } from '@/components/ui/button';
import { PublicLayout } from '../components/PublicLayout';

const STEPS = [1, 2, 3, 4] as const;

/** Front door of the platform: what it does, and where each kind of visitor goes next. */
export default function HomePage(): JSX.Element {
  const { t } = useI18n();
  const mySpace = useMySpace();
  const organise = mySpace ?? paths.createAccount;
  return (
    <ThemeProvider value={null}>
      <PublicLayout>
        <section className="mx-auto max-w-6xl px-4 py-6 md:px-6">
          <div className="flex flex-wrap items-center gap-12 rounded-hero bg-peach px-6 py-14 md:px-12">
            <div className="flex min-w-0 flex-[1_1_26rem] flex-col gap-6">
              <h1 className="text-4xl font-bold leading-tight tracking-tight text-brand-text md:text-6xl">{t('site.home.title')}</h1>
              <p className="max-w-xl text-lg text-muted">{t('site.home.lead')}</p>
              <div className="flex flex-wrap gap-3">
                <LinkButton to={organise} size="lg">{t(mySpace ? 'site.nav.mySpace' : 'site.home.organise')}</LinkButton>
                <LinkButton to={paths.signUps} size="lg" variant="outline">{t('signup.cta')}</LinkButton>
              </div>
              <p className="text-sm text-muted">{t('site.home.noAccount')}</p>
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
            <LinkButton to={organise} size="lg" variant="accent">{t(mySpace ? 'site.nav.mySpace' : 'site.nav.createSpace')}</LinkButton>
          </div>
        </section>
      </PublicLayout>
    </ThemeProvider>
  );
}
