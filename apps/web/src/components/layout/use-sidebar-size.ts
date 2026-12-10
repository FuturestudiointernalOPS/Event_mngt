import { useCallback, useState } from 'react';

export const MIN_WIDTH = 200;
export const MAX_WIDTH = 360;
export const DEFAULT_WIDTH = 240;
export const COLLAPSED_WIDTH = 76;
const STORAGE_KEY = 'ep.sidebar';

export const clampWidth = (width: number): number => Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width)));

interface SidebarSize {
  width: number;
  collapsed: boolean;
}

/** A per-viewer convenience: storage may be unavailable, then the defaults apply. */
function read(): SidebarSize {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<SidebarSize>;
    return { width: clampWidth(Number(saved.width) || DEFAULT_WIDTH), collapsed: saved.collapsed === true };
  } catch {
    return { width: DEFAULT_WIDTH, collapsed: false };
  }
}

export function useSidebarSize(): SidebarSize & { setWidth: (width: number) => void; toggle: () => void } {
  const [size, setSize] = useState(read);

  const update = useCallback((change: (current: SidebarSize) => SidebarSize) => {
    setSize((current) => {
      const next = change(current);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* the choice just will not be remembered */
      }
      return next;
    });
  }, []);

  const setWidth = useCallback((width: number) => update((c) => ({ ...c, width: clampWidth(width) })), [update]);
  const toggle = useCallback(() => update((c) => ({ ...c, collapsed: !c.collapsed })), [update]);

  return { ...size, setWidth, toggle };
}
