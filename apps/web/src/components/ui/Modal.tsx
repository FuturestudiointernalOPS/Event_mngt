import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './button';

interface ModalProps {
  title: string;
  closeLabel: string;
  children: ReactNode;
  onClose: () => void;
}

/** A pop-up window over the page. A confirmation asked from inside it opens above it. */
export function Modal({ title, closeLabel, children, onClose }: ModalProps): JSX.Element {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent): void => {
      // While a confirmation is up, Escape is its own.
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('[role="alertdialog"]')) close.current();
    };
    window.addEventListener('keydown', onKey);
    panel.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus();
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4" role="presentation" onClick={onClose}>
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="page-enter max-h-[90vh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-card border border-line bg-brand-background p-6 shadow-[var(--shadow-card)] focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-lg font-semibold text-brand-text">{title}</h2>
          <Button size="sm" variant="outline" onClick={onClose}>{closeLabel}</Button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
