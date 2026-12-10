import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/app/providers/I18nProvider';
import { BadgeCard } from './BadgeCard';
import * as image from './badge-image';

const badge = { payload: 'ep-badge:x', name: 'Ama K', eventName: 'Expo', category: null, reference: 'EP-1' };

describe('BadgeCard', () => {
  it('saves the badge once by itself right after sign-up, and not otherwise', async () => {
    vi.spyOn(image, 'renderBadge').mockResolvedValue('data:image/png;base64,AAAA');
    const download = vi.spyOn(image, 'downloadBadge').mockResolvedValue(undefined);
    const view = (auto: boolean) => (
      <I18nProvider>
        <BadgeCard {...badge} autoDownload={auto} />
      </I18nProvider>
    );

    const plain = render(view(false));
    expect(download).not.toHaveBeenCalled();
    plain.unmount();

    const { rerender } = render(view(true));
    rerender(view(true));
    expect(await screen.findByRole('button')).toBeInTheDocument();
    expect(download).toHaveBeenCalledTimes(1);
  });
});
