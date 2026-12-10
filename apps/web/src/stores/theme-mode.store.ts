import { create } from 'zustand';
import { applyMode, persistMode, resolveInitialMode, type ThemeMode } from '@/lib/theme-mode';

interface ThemeModeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

export const useThemeMode = create<ThemeModeState>((set, get) => ({
  mode: resolveInitialMode(),
  setMode: (mode) => {
    persistMode(mode);
    applyMode(mode);
    set({ mode });
  },
  toggle: () => get().setMode(get().mode === 'dark' ? 'light' : 'dark'),
}));
