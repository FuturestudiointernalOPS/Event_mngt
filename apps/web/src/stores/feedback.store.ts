import { create } from 'zustand';

export interface Toast {
  id: number;
  tone: 'success' | 'error';
  message: string;
}

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
}

interface FeedbackState {
  toasts: Toast[];
  pending: (ConfirmRequest & { resolve: (ok: boolean) => void }) | null;
  dismiss: (id: number) => void;
  answer: (ok: boolean) => void;
}

let nextId = 1;

/** Passing messages and yes/no questions: one place, one look, instead of browser dialogs. */
export const useFeedbackStore = create<FeedbackState>((set, get) => ({
  toasts: [],
  pending: null,
  dismiss: (id) => set({ toasts: get().toasts.filter((toast) => toast.id !== id) }),
  answer: (ok) => {
    get().pending?.resolve(ok);
    set({ pending: null });
  },
}));

export function notify(message: string, tone: Toast['tone'] = 'success'): void {
  const id = nextId++;
  // The same message is not stacked twice, and at most three are on screen.
  const others = useFeedbackStore.getState().toasts.filter((toast) => toast.message !== message);
  useFeedbackStore.setState({ toasts: [...others, { id, tone, message }].slice(-3) });
  setTimeout(() => useFeedbackStore.getState().dismiss(id), tone === 'success' ? 3500 : 9000);
}

export function confirmAction(request: ConfirmRequest): Promise<boolean> {
  useFeedbackStore.getState().pending?.resolve(false);
  return new Promise((resolve) => useFeedbackStore.setState({ pending: { ...request, resolve } }));
}
