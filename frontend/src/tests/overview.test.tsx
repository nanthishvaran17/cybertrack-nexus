import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import OverviewPage from '@/pages/OverviewPage';
import api from '@/lib/api';

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn(),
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
    hasRole: (...roles: string[]) => roles.includes('hod'),
  }),
}));

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="recharts-container" style={{ width: 500, height: 300 }}>
        {children}
      </div>
    ),
  };
});

function renderOverview() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <OverviewPage />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

describe('OverviewPage Executive Matrix & Leaderboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.get as ReturnType<typeof vi.fn>).mockImplementation((url: string) => {
      if (url === '/analytics/overview') {
        return Promise.resolve({
          data: {
            total_active_students: 120,
            students_with_linked_platforms: 108,
            verified_certificates: 42,
            pending_evidence: 6,
            sync_success_rate: 99.4,
            platform_adoption: [],
          },
        });
      }
      if (url === '/settings/department') {
        return Promise.resolve({
          data: {
            department_id: 'dept-1',
            dept_code: 'CSE-CS',
            dept_name: 'CSE (Cyber Security)',
            academic_year: '2026-2027',
            min_thm_rooms: 25,
            min_leetcode: 100,
            min_certificates: 2,
            auto_flag_days: 14,
            sync_frequency_hours: 6,
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
  });

  it('renders Department Skill Domain Competency with Matrix/Radar switch and Student Leaderboard scope tabs', async () => {
    const user = userEvent.setup();
    renderOverview();

    expect(await screen.findByText(/Department Skill Domain Competency/i)).toBeInTheDocument();
    expect(screen.getByText(/81\.8% Avg/i)).toBeInTheDocument();
    expect(screen.getByText(/4\/5 Above Benchmark/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Radar/i }));
    expect(screen.getByRole('button', { name: /Matrix/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Matrix/i }));
    expect(screen.getByText(/Web Application Security \(OWASP Top 10\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^LeetCode$/i }));
    expect(screen.getByText(/280 solved/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Verified Certs$/i }));
    expect(screen.getAllByText(/5 certs/i).length).toBeGreaterThan(0);
  });
});
