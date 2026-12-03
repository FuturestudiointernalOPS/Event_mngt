import { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { buttonClass, type ButtonSize, type ButtonVariant } from './button-styles';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', type = 'button', ...props },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClass({ variant, size, className })} {...props} />;
});

export interface LinkButtonProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/** A router link that looks exactly like a Button. */
export function LinkButton({ variant = 'primary', size = 'md', className, ...props }: LinkButtonProps): JSX.Element {
  return <Link className={buttonClass({ variant, size, className })} {...props} />;
}

/** Square icon-only button; always needs an accessible label. */
export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string }>(
  function IconButton({ label, className, type = 'button', children, ...props }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={cn(buttonClass({ variant: 'ghost', size: 'sm', className: 'w-8 px-0' }), className)}
        {...props}
      >
        {children}
      </button>
    );
  },
);

/** Inline text link: one colour, underline on hover, everywhere. */
export function TextLink({ className, muted, ...props }: LinkProps & { muted?: boolean }): JSX.Element {
  return (
    <Link
      className={cn(
        'rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/50',
        muted ? 'text-muted hover:text-brand-text' : 'text-brand-link',
        className,
      )}
      {...props}
    />
  );
}
