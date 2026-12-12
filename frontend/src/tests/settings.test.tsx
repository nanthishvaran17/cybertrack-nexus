import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import SettingsPage from '@/pages/SettingsPage';
import api from '@/lib/api';

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'hod-1',
      email: 'hod@nandhaengg.edu.in',
      display_name: 'Dr. S. Ramesh',
      roles: ['hod'],
      is_active: true,
    },
    setDisplayNameLocal: vi.fn(),
    hasRole: (...roles: string[]) => roles.includes('hod'),
  }),
}));

const MOCK_SETTINGS = {
  department_id: 'dept-1',
  dept_code: 'CSE-CS',
  dept_name: 'Computer Science and Engineering (Cyber Security)',
  academic_year: '2026-2027',
  min_thm_rooms: 25,
  min_leetcode: 100,
  min_certificates: 2,
  auto_flag_days: 14,
  sync_frequency_hours: 6,
  webhook_ingestion_token: 'ctn_live_sec_testtoken123456',
  updated_at: '2026-12-12T05:00:00Z',
};

const MOCK_ROLES = {
  role_definitions: [
    { role: 'hod', title: 'Head of Department (HOD)', description: 'Full audit access', active_user_count: 1, status: 'Active' },
    { role: 'admin', title: 'System Administrator', description: 'System setup', active_user_count: 0, status: 'Active' },
    { role: 'staff', title: 'Faculty Mentor / Staff', description: 'Cohort supervision', active_user_count: 2, status: 'Active' },
    { role: 'student', title: 'Enrolled Student', description: 'Personal dashboard', active_user_count: 8, status: 'Active' },
  ],
  users: [
    {
      id: 'hod-1',
      email: 'hod@nandhaengg.edu.in',
      display_name: 'Dr. S. Ramesh',
      is_active: true,
      roles: ['hod'],
    },
    {
      id: 'staff-1',
      email: 'mentor1@nandhaengg.edu.in',
      display_name: 'Prof. Priya K',
      is_active: true,
      roles: ['staff'],
    },
  ],
};

function renderSettings() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <SettingsPage />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

describe('SettingsPage Backend Integration', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    (api.get as ReturnType<typeof vi.fn>).mockImplementation((url: string) => {
      if (url === '/settings/department') return Promise.resolve({ data: MOCK_SETTINGS });
      if (url === '/settings/roles') return Promise.resolve({ data: MOCK_ROLES });
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
  });

  it('loads department settings from backend and saves updates', async () => {
    const user = userEvent.setup();
    (api.patch as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: { ...MOCK_SETTINGS, dept_code: 'CSE-CYB', min_thm_rooms: 35 },
    });

    renderSettings();

    await user.click(screen.getAllByRole('button', { name: /Department & Targets/i })[0]);
    const deptCodeInput = await screen.findByLabelText(/Department Code/i);
    expect(deptCodeInput).toHaveValue('CSE-CS');

    await user.clear(deptCodeInput);
    await user.type(deptCodeInput, 'CSE-CYB');

    const thmInput = screen.getByLabelText(/TryHackMe Rooms/i);
    await user.clear(thmInput);
    await user.type(thmInput, '35');

    await user.click(screen.getByRole('button', { name: /Save Settings/i }));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/settings/department', {
        dept_code: 'CSE-CYB',
        dept_name: 'Computer Science and Engineering (Cyber Security)',
        academic_year: '2026-2027',
        min_thm_rooms: 35,
        min_leetcode: 100,
        min_certificates: 2,
        auto_flag_days: 14,
        sync_frequency_hours: 6,
      });
    });

    expect(await screen.findByText(/settings saved successfully/i)).toBeInTheDocument();
  });

  it('supports webhook token reveal/rotate and staff role assignment', async () => {
    const user = userEvent.setup();
    (api.post as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: { webhook_ingestion_token: 'ctn_live_sec_rotated999', updated_at: '2026-12-12T06:00:00Z' },
    });
    (api.patch as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: { id: 'staff-1', email: 'mentor1@nandhaengg.edu.in', display_name: 'Prof. Priya K', is_active: true, roles: ['admin'] },
    });

    renderSettings();

    await user.click(screen.getAllByRole('button', { name: /Sync & API Keys/i })[0]);
    const tokenInput = await screen.findByLabelText(/Nexus Webhook Ingestion Token/i);
    expect(tokenInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /Reveal webhook token/i }));
    expect(tokenInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /Rotate Key/i }));
    await user.click(screen.getByRole('button', { name: /Confirm Rotate/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/settings/webhook-token/rotate');
    });

    await user.click(screen.getAllByRole('button', { name: /Staff & Role Access/i })[0]);
    expect(await screen.findByText('Prof. Priya K')).toBeInTheDocument();

    const roleSelect = screen.getByRole('button', { name: /Role for Prof\. Priya K/i });
    await user.click(roleSelect);
    await user.click(screen.getByRole('option', { name: /System Administrator/i }));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/settings/roles/staff-1', {
        roles: ['admin'],
      });
    });
  });
});
