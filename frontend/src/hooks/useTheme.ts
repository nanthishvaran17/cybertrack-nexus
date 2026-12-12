// Theme synchronization hook for CyberTrack Nexus (Light & Dark modes)
import { useCallback, useEffect, useState, type MouseEvent as ReactMouseEvent } from 'react';

export type ThemeMode = 'light' | 'dark';

export type ThemeOrigin =
  | { x: number; y: number }
  | { clientX: number; clientY: number; currentTarget?: EventTarget | null }
  | ReactMouseEvent<HTMLElement>
  | MouseEvent
  | undefined;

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
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', isDark ? '#070913' : '#3154f5');
  }
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage write errors in restricted contexts
  }
}

function getTransitionCoords(origin?: ThemeOrigin): { x: number; y: number } {
  const fallback = {
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 0,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 0,
  };
  if (!origin) return fallback;

  if ('x' in origin && 'y' in origin && typeof origin.x === 'number' && typeof origin.y === 'number') {
    return { x: origin.x, y: origin.y };
  }

  if ('clientX' in origin && 'clientY' in origin) {
    // Keyboard activation on a button dispatches clientX=0, clientY=0; center on button if available
    if (origin.clientX === 0 && origin.clientY === 0 && origin.currentTarget instanceof Element) {
      const rect = origin.currentTarget.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
    if (origin.clientX !== 0 || origin.clientY !== 0) {
      return { x: origin.clientX, y: origin.clientY };
    }
  }

  return fallback;
}

export function dispatchThemeSet(mode: ThemeMode, origin?: ThemeOrigin): void {
  const currentMode: ThemeMode = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  if (currentMode === mode) {
    applyTheme(mode);
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: mode }));
    return;
  }

  const commit = () => {
    applyTheme(mode);
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: mode }));
  };

  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => {
      ready: Promise<void>;
      finished: Promise<void>;
    };
  };

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (typeof doc.startViewTransition !== 'function' || prefersReducedMotion) {
    commit();
    return;
  }

  const { x, y } = getTransitionCoords(origin);
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  document.documentElement.classList.add('vt-theme-switching');
  const transition = doc.startViewTransition(() => {
    commit();
  });

  transition.ready
    .then(() => {
      if (typeof document.documentElement.animate === 'function') {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 500,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      }
    })
    .catch(() => {
      // Ignore canceled view transition errors on rapid toggles
    });

  transition.finished
    .catch(() => {})
    .finally(() => {
      document.documentElement.classList.remove('vt-theme-switching');
    });
}

export function dispatchThemeToggle(origin?: ThemeOrigin): void {
  const next: ThemeMode = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
  dispatchThemeSet(next, origin);
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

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

  const setTheme = useCallback((mode: ThemeMode, origin?: ThemeOrigin) => {
    dispatchThemeSet(mode, origin);
  }, []);

  const toggleTheme = useCallback((origin?: ThemeOrigin) => {
    dispatchThemeToggle(origin);
  }, []);

  return {
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme,
  };
}
