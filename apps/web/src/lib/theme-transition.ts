interface ViewTransitionLike {
  ready: Promise<void>;
}
type StartViewTransition = (callback: () => void) => ViewTransitionLike;

const FADE_CLASS = 'theme-fade';
const REVEAL_MS = 700;

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Runs a theme change with a circular reveal growing from `origin` (the toggle button).
 *
 * Uses the View Transitions API where it exists. Elsewhere the colours cross-fade through a
 * short-lived CSS class, and with reduced motion the change is instant.
 */
export function runThemeTransition(update: () => void, origin: { x: number; y: number }): void {
  const start = (document as Document & { startViewTransition?: StartViewTransition })
    .startViewTransition;

  if (prefersReducedMotion()) {
    update();
    return;
  }

  if (!start) {
    const root = document.documentElement;
    root.classList.add(FADE_CLASS);
    update();
    window.setTimeout(() => root.classList.remove(FADE_CLASS), 500);
    return;
  }

  const { x, y } = origin;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = start.call(document, update);

  void transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration: REVEAL_MS,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    })
    .catch(() => undefined);
}
