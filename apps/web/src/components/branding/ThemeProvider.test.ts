import { DEFAULT_BRANDING, type Branding } from '@event-platform/shared';
import { describe, expect, it } from 'vitest';
import { applyBranding, readableTextOn } from './ThemeProvider';

/**
 * Smoke test for the test environment itself: `applyBranding` touches the DOM, so
 * this fails loudly if the configured environment is wrong or the setup file is
 * missing — instead of the suite passing vacuously.
 */
const customBranding: Branding = {
  ...DEFAULT_BRANDING,
  primaryColor: '#123456',
  textColor: '#0F0F0F',
  borderRadius: '1rem',
};

describe('applyBranding', () => {
  it('writes brand tokens onto the document root', () => {
    applyBranding(customBranding);

    const root = document.documentElement.style;
    expect(root.getPropertyValue('--brand-primary').toLowerCase()).toBe('#123456');
    expect(root.getPropertyValue('--brand-radius')).toBe('1rem');
  });

  it('falls back to the neutral palette when no workspace branding is resolved', () => {
    applyBranding(null);

    const root = document.documentElement.style;
    expect(root.getPropertyValue('--brand-primary').toLowerCase()).toBe(
      DEFAULT_BRANDING.primaryColor.toLowerCase(),
    );
  });

  it('never writes the neutral tokens, so a tenant cannot make the interface unreadable', () => {
    document.documentElement.style.setProperty('--brand-surface', '#7f6666');
    applyBranding({ ...customBranding, surfaceColor: '#7f6666', textColor: '#172B4D' });

    const root = document.documentElement.style;
    expect(root.getPropertyValue('--brand-surface')).toBe('');
    expect(root.getPropertyValue('--brand-background')).toBe('');
    expect(root.getPropertyValue('--brand-text')).toBe('');
    expect(root.getPropertyValue('--brand-primary').toLowerCase()).toBe('#123456');
  });

  it('picks a readable text colour for the brand fills', () => {
    expect(readableTextOn('#1B3F5F')).toBe('#ffffff');
    expect(readableTextOn('#F5D90A')).toBe('#14283b');
    expect(readableTextOn('not-a-colour')).toBe('#ffffff');
  });
});
