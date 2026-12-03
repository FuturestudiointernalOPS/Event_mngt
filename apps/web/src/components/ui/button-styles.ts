import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brand-primary text-on-primary hover:bg-primary-deep',
  secondary: 'bg-primary-soft text-brand-link hover:bg-primary-softer',
  outline: 'border border-control bg-brand-surface text-brand-text hover:bg-primary-soft',
  accent: 'bg-brand-accent text-on-accent hover:brightness-95',
  ghost: 'text-muted hover:bg-primary-soft hover:text-brand-text',
  danger: 'border border-danger/25 bg-danger-soft text-danger hover:bg-danger hover:text-white',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-sm',
  lg: 'h-13 px-7 text-base',
};

/**
 * The single look of every button and button-like link in the product.
 * Same shape, same hover, same focus ring, same pressed state: only the colour role changes.
 */
export function buttonClass(options: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}): string {
  const { variant = 'primary', size = 'md', className } = options;
  return cn(
    'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold',
    'transition duration-150 active:scale-[0.97]',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-surface',
    'disabled:pointer-events-none disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

/** Quiet navigation item (sidebar, settings menu, tabs): one shape, active = filled. */
export function navItemClass(active: boolean, className?: string): string {
  return cn(
    'flex items-center gap-3 whitespace-nowrap rounded-brand px-3 py-2.5 text-sm font-medium transition duration-150',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/50',
    active ? 'bg-brand-primary text-on-primary' : 'text-muted hover:bg-primary-soft hover:text-brand-text',
    className,
  );
}

/** Underlined tab, the one look of every tab bar. `night` sits on the aubergine console header. */
export function tabClass(active: boolean, tone: 'light' | 'night' = 'light'): string {
  const colors =
    tone === 'night'
      ? active ? 'border-brand-accent text-white' : 'border-transparent text-night-text hover:text-white'
      : active ? 'border-brand-primary text-brand-text' : 'border-transparent text-muted hover:text-brand-text';
  return cn(
    'inline-flex min-h-11 items-center whitespace-nowrap border-b-[3px] px-1 text-sm font-semibold transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-primary/50',
    colors,
  );
}
