import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import SettingsPage from '@/pages/SettingsPage';
import { applyTheme, dispatchThemeSet } from '@/hooks/useTheme';

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'hod-1',
      email: 'hod@nandhaengg.edu.in',
      display_name: 'Department HOD',
      roles: ['hod'],
      is_active: true,
    },
    token: 'test-token',
    isLoading: false,
    login: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
    setDisplayNameLocal: vi.fn(),
    hasRole: (...roles: string[]) => roles.includes('hod'),
  }),
}));

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn().mockRejectedValue(new Error('offline in test')),
    patch: vi.fn().mockRejectedValue(new Error('offline in test')),
    post: vi.fn().mockRejectedValue(new Error('offline in test')),
  },
}));

describe('Theme Switching Synchronization', () => {
  beforeEach(() => {
    localStorage.clear();
    applyTheme('dark');
  });

  it('syncs Light/Dark switching between AppShell footer toggle, SettingsPage preview cards, and Alt+T shortcut', async () => {
    const user = userEvent.setup();
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AppShell>
            <SettingsPage />
          </AppShell>
        </MemoryRouter>
      </QueryClientProvider>
    );

    // Starts in dark mode
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('ctn_theme')).toBe('dark');

    // Click sidebar footer toggle to switch to Light Mode
    const toLightBtn = screen.getByRole('button', { name: /Switch to Light Mode/i });
    await user.click(toLightBtn);

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(localStorage.getItem('ctn_theme')).toBe('light');

    // Open Appearance & Workspace in SettingsPage and verify Light card is active
    await user.click(screen.getAllByRole('button', { name: /Appearance & Workspace/i })[0]);
    const darkCard = screen.getByRole('button', { name: /Obsidian Void \(Dark\)/i });
    await user.click(darkCard);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('ctn_theme')).toBe('dark');
    expect(screen.getByRole('button', { name: /Switch to Light Mode/i })).toBeInTheDocument();

    // Alt + T global shortcut toggles theme cleanly back to light
    fireEvent.keyDown(window, { key: 't', altKey: true });
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(screen.getByRole('button', { name: /Switch to Dark Mode/i })).toBeInTheDocument();
  });

  it('uses Telegram-style circular View Transition animation when supported', async () => {
    const animateMock = vi.fn();
    const origAnimate = document.documentElement.animate;
    document.documentElement.animate = animateMock;

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
      };
    };
    const origStartVT = doc.startViewTransition;
    const startVTMock = vi.fn((cb: () => void) => {
      cb();
      return {
        ready: Promise.resolve(),
        finished: Promise.resolve(),
        updateCallbackDone: Promise.resolve(),
        skipTransition: vi.fn(),
        types: new Set<string>(),
      };
    });
    doc.startViewTransition = startVTMock as unknown as typeof doc.startViewTransition;

    try {
      dispatchThemeSet('light', { x: 120, y: 640 });
      expect(startVTMock).toHaveBeenCalledTimes(1);
      expect(document.documentElement.classList.contains('dark')).toBe(false);

      await Promise.resolve();
      expect(animateMock).toHaveBeenCalledWith(
        expect.objectContaining({
          clipPath: [
            'circle(0px at 120px 640px)',
            expect.stringMatching(/^circle\(\d+(\.\d+)?px at 120px 640px\)$/),
          ],
        }),
        expect.objectContaining({
          pseudoElement: '::view-transition-new(root)',
        })
      );
    } finally {
      doc.startViewTransition = origStartVT;
      document.documentElement.animate = origAnimate;
    }
  });
});
