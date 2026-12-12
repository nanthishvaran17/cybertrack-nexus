import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SettingsPage from '@/pages/SettingsPage';
import ProfilePage from '@/pages/ProfilePage';
import type { AuthUser } from '@/types';

let mockUser: AuthUser = {
  id: 'u-hod',
  email: 'hod@nandhaengg.edu.in',
  display_name: 'Dr. S. Ramesh (HOD)',
  roles: ['hod'],
  is_active: true,
};

const mockLogout = vi.fn();
const mockSetDisplayNameLocal = vi.fn((name: string) => {
  mockUser = { ...mockUser, display_name: name };
});

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    token: 'test-token',
    isLoading: false,
    login: vi.fn(),
    logout: mockLogout,
    refreshUser: vi.fn(),
    setDisplayNameLocal: mockSetDisplayNameLocal,
    hasRole: (...roles: AuthUser['roles']) => roles.some((r) => mockUser.roles.includes(r)),
  }),
}));

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn().mockRejectedValue(new Error('offline in unit test')),
    patch: vi.fn().mockRejectedValue(new Error('offline in unit test')),
    post: vi.fn().mockRejectedValue(new Error('offline in unit test')),
  },
}));

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Role-Based Settings & Profile Pages', () => {
  beforeEach(() => {
    localStorage.clear();
    mockLogout.mockReset();
    mockSetDisplayNameLocal.mockClear();
  });

  it('renders Mentor & Workspace Settings for Faculty Mentor (staff) and hides HOD-only controls', async () => {
    const user = userEvent.setup();
    mockUser = {
      id: 'u-staff-1',
      email: 'mentor1@nandhaengg.edu.in',
      display_name: 'Prof. Priya K (Faculty Mentor)',
      roles: ['staff'],
      is_active: true,
    };

    renderWithQuery(<SettingsPage />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Mentor & Workspace Settings/i);
    expect(screen.getAllByText(/Mentoring & Review/i).length).toBeGreaterThan(0);

    // HOD/Admin sections must not be rendered for staff mentor
    expect(screen.queryByText(/Staff & Role Access/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Department & Targets/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Sync & API Keys/i)).not.toBeInTheDocument();

    // Switch to Mentoring & Review and save
    await user.click(screen.getAllByRole('button', { name: /Mentoring & Review/i })[0]);
    const daysInput = screen.getByLabelText(/Mentee Inactivity Alert \(Days\)/i) as HTMLInputElement;
    await user.clear(daysInput);
    await user.type(daysInput, '10');

    await user.click(screen.getByRole('button', { name: /Save Settings/i }));
    expect(await screen.findByText(/Faculty Mentor settings saved successfully\./i)).toBeInTheDocument();
  });

  it('renders Department & Role Settings with Staff Role Directory for HOD', async () => {
    const user = userEvent.setup();
    mockUser = {
      id: 'u-hod',
      email: 'hod@nandhaengg.edu.in',
      display_name: 'Dr. S. Ramesh (HOD)',
      roles: ['hod'],
      is_active: true,
    };

    renderWithQuery(<SettingsPage />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Department & Role Settings/i);

    await user.click(screen.getAllByRole('button', { name: /Staff & Role Access/i })[0]);
    expect(screen.getByText(/Prof\. Priya K \(Faculty Mentor\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Prof\. Anand Kumar \(Cyber Lab In-Charge\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Role Capability Matrix/i)).toBeInTheDocument();
  });

  it('renders accurate role clearance and restricted permissions on ProfilePage for staff', async () => {
    const user = userEvent.setup();
    mockUser = {
      id: 'u-staff-2',
      email: 'mentor2@nandhaengg.edu.in',
      display_name: 'Prof. Anand Kumar (Cyber Lab In-Charge)',
      roles: ['staff'],
      is_active: true,
    };

    renderWithQuery(<ProfilePage />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Prof\. Anand Kumar/i);
    expect(screen.getByText(/Level 2 · Cohort Supervision/i)).toBeInTheDocument();
    expect(screen.getAllByText('Granted').length).toBe(2);
    expect(screen.getAllByText('Restricted').length).toBe(2);

    // Revoke secondary session requires confirmation popup
    await user.click(screen.getByRole('button', { name: /Active Sessions \(2\)/i }));
    await user.click(screen.getByRole('button', { name: /^Revoke$/i }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent(/Revoke device session\?/i);
    await user.click(screen.getByRole('button', { name: /Revoke Session/i }));
    expect(screen.getByRole('button', { name: /Active Sessions \(1\)/i })).toBeInTheDocument();

    // Sign out opens confirmation popup and cancels cleanly before confirming
    await user.click(screen.getByRole('button', { name: /Sign Out/i }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent(/Sign out of CyberTrack Nexus\?/i);
    await user.click(screen.getByRole('button', { name: /^Cancel$/i }));
    expect(mockLogout).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /^Sign Out$/i }));
    const dialogButtons = screen.getAllByRole('button', { name: /^Sign Out$/i });
    await user.click(dialogButtons[dialogButtons.length - 1]);
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
