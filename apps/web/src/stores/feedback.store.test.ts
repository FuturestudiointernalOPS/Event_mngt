import { describe, expect, it } from 'vitest';
import { confirmAction, notify, useFeedbackStore } from './feedback.store';

describe('feedback store', () => {
  it('does not stack the same message and keeps at most three', () => {
    ['a', 'a', 'b', 'c', 'd'].forEach((message) => notify(message));
    expect(useFeedbackStore.getState().toasts.map((toast) => toast.message)).toEqual(['b', 'c', 'd']);
  });

  it('resolves a confirmation with the answer, and refuses one that is replaced', async () => {
    const request = { title: 't', message: 'm', confirmLabel: 'ok' };
    const first = confirmAction(request);
    const second = confirmAction(request);
    useFeedbackStore.getState().answer(true);
    await expect(first).resolves.toBe(false);
    await expect(second).resolves.toBe(true);
  });
});
