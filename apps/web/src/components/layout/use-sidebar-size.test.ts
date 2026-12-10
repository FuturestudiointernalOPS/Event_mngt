import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_WIDTH, MAX_WIDTH, MIN_WIDTH, useSidebarSize } from './use-sidebar-size';

describe('useSidebarSize', () => {
  beforeEach(() => window.localStorage.clear());

  it('keeps the width within bounds and remembers the choice', () => {
    const first = renderHook(() => useSidebarSize());
    expect(first.result.current).toMatchObject({ width: DEFAULT_WIDTH, collapsed: false });

    act(() => first.result.current.setWidth(10));
    expect(first.result.current.width).toBe(MIN_WIDTH);
    act(() => first.result.current.setWidth(900));
    act(() => first.result.current.toggle());

    expect(renderHook(() => useSidebarSize()).result.current).toMatchObject({ width: MAX_WIDTH, collapsed: true });
  });

  it('ignores a damaged stored value', () => {
    window.localStorage.setItem('ep.sidebar', 'not json');
    expect(renderHook(() => useSidebarSize()).result.current.width).toBe(DEFAULT_WIDTH);
  });
});
