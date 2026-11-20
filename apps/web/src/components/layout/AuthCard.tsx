import type { ReactNode } from 'react';
import { ThemeProvider } from '@/components/branding/ThemeProvider';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

/** Centered card used by the account screens, themed with the neutral platform brand. */
export function AuthCard({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  return (
    <ThemeProvider value={null}>
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-background px-4">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-accent/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-brand-primary/10 blur-3xl" />
        <ThemeToggle className="absolute right-4 top-4" />
        <div className="relative w-full max-w-md">
          <p className="mb-6 text-center text-lg font-semibold tracking-tight text-brand-link">
            Event Platform
          </p>
          <div className="rounded-card border border-line bg-brand-surface p-8 shadow-[var(--shadow-card)]">
            <h1 className="text-2xl font-semibold tracking-tight text-brand-text">{title}</h1>
            <div className="mt-6 space-y-4">{children}</div>
          </div>
        </div>
      </div>
    </ThemeProvider>
  );
}
