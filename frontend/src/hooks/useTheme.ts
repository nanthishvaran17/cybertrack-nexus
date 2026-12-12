// Theme synchronization hook for CyberTrack Nexus (Light & Dark modes)
import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'ctn_theme';
const THEME_EVENT = 'ctn-theme-change';

export function getInitialTheme(): ThemeMode {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyTheme(mode: ThemeMode): void {
  const isDark = mode === 'dark';
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = mode;
  root.style.backgroundColor = isDark ? '#070913' : '#f4f6fb';
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage write errors in restricted contexts
  }
}

export function dispatchThemeSet(mode: ThemeMode): void {
  applyTheme(mode);
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: mode }));
}

export function dispatchThemeToggle(): void {
  const next: ThemeMode = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
  dispatchThemeSet(next);
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onThemeEvent = (e: Event) => {
      const next = (e as CustomEvent<ThemeMode>).detail;
      if (next === 'light' || next === 'dark') {
        setThemeState(next);
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
        applyTheme(e.newValue);
        setThemeState(e.newValue);
      }
    };
    window.addEventListener(THEME_EVENT, onThemeEvent);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, onThemeEvent);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    dispatchThemeSet(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    dispatchThemeToggle();
  }, []);

  return {
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme,
  };
}
