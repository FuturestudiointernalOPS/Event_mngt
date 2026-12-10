import { DEFAULT_BRANDING, type Branding } from '@event-platform/shared';
import { setBrandTitle } from '@/lib/page-title';
import { createContext, useContext, useEffect, type ReactNode } from 'react';

export interface BrandingContextValue {
  organization: { id?: string; slug: string; name: string };
  branding: Branding;
}

const BrandingContext = createContext<BrandingContextValue | null>(null);

/**
 * Applies the resolved workspace branding as CSS custom properties on :root.
 *
 * Applied on the document root rather than a wrapper element so dialogs, portals and
 * toasts inherit the tenant theme too. Never renders another tenant's colours: callers
 * pass null while context is loading, which resets to the neutral defaults.
 */
export function ThemeProvider({
  value,
  children,
}: {
  value: BrandingContextValue | null;
  children: ReactNode;
}): JSX.Element {
  useEffect(() => {
    applyBranding(value?.branding ?? null);
    if (value) {
      setBrandTitle(value.organization.name);
    }
  }, [value]);

  return <BrandingContext.Provider value={value}>{children}</BrandingContext.Provider>;
}

export function useBranding(): BrandingContextValue | null {
  return useContext(BrandingContext);
}

export function applyBranding(branding: Branding | null): void {
  const resolved = branding ?? DEFAULT_BRANDING;
  const root = document.documentElement;

  root.style.setProperty('--brand-primary', resolved.primaryColor);
  root.style.setProperty('--brand-secondary', resolved.secondaryColor);
  root.style.setProperty('--brand-accent', resolved.accentColor);
  // Neutral surfaces, canvas and body text belong to the light / dark mode (the stylesheet),
  // never to the tenant: a custom surface colour could make cards and text unreadable.
  // A value written by an older build is cleared so it cannot leak through.
  for (const name of ['--brand-background', '--brand-surface', '--brand-text']) {
    root.style.removeProperty(name);
  }
  root.style.setProperty('--brand-on-primary', readableTextOn(resolved.primaryColor));
  root.style.setProperty('--brand-on-accent', readableTextOn(resolved.accentColor));

  if (resolved.borderRadius) {
    root.style.setProperty('--brand-radius', resolved.borderRadius);
  }

  const favicon = document.getElementById('brand-favicon');
  if (favicon instanceof HTMLLinkElement && resolved.faviconUrl) {
    favicon.href = resolved.faviconUrl;
  }
}

/** Black or white, whichever reads better on the given brand colour (WCAG relative luminance). */
export function readableTextOn(hex: string): string {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return '#ffffff';
  const value = parseInt(match[1] ?? '', 16);
  const channel = (shift: number): number => {
    const c = ((value >> shift) & 255) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
  return luminance > 0.4 ? '#14283b' : '#ffffff';
}
