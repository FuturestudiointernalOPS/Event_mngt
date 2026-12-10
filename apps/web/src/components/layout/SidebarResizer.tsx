import { DEFAULT_WIDTH, MAX_WIDTH, MIN_WIDTH } from './use-sidebar-size';

/** The right edge of the sidebar: drag it, use the arrow keys, or double-click to reset. */
export function SidebarResizer({ width, onResize, label }: { width: number; onResize: (width: number) => void; label: string }): JSX.Element {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={MIN_WIDTH}
      aria-valuemax={MAX_WIDTH}
      aria-valuenow={width}
      tabIndex={0}
      title={label}
      className="absolute inset-y-0 -right-1 z-10 hidden w-2 cursor-col-resize touch-none transition-colors hover:bg-brand-primary/40 focus-visible:bg-brand-primary/60 focus-visible:outline-none md:block"
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        // The sidebar starts at the left edge, so the pointer position is the wanted width.
        if (event.currentTarget.hasPointerCapture(event.pointerId)) onResize(event.clientX);
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') onResize(width - 16);
        if (event.key === 'ArrowRight') onResize(width + 16);
      }}
      onDoubleClick={() => onResize(DEFAULT_WIDTH)}
    />
  );
}
