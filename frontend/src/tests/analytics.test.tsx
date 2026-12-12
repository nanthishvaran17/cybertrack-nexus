import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import AnalyticsPage from '@/pages/AnalyticsPage';
import api from '@/lib/api';

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="recharts-container" style={{ width: 500, height: 260 }}>
        {children}
      </div>
    ),
  };
});

function renderAnalytics() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <AnalyticsPage />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

describe('AnalyticsPage Platform × Student × Year Cross-Check', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.get as ReturnType<typeof vi.fn>).mockImplementation((url: string) => {
      if (url === '/analytics/overview') {
        return Promise.resolve({
          data: {
            total_active_students: 2,
            students_with_linked_platforms: 2,
            verified_certificates: 5,
            pending_evidence: 1,
            sync_success_rate: 100,
            platform_adoption: [
              { platform: 'TryHackMe', count: 2 },
              { platform: 'Hack The Box', count: 1 },
              { platform: 'Cisco Networking Academy', count: 1 },
            ],
          },
        });
      }
      if (url === '/platforms') {
        return Promise.resolve({
          data: [
            { id: 'p-thm', slug: 'tryhackme', display_name: 'TryHackMe', enabled: true, supported_capabilities: {} },
            { id: 'p-htb', slug: 'hackthebox', display_name: 'Hack The Box', enabled: true, supported_capabilities: {} },
            { id: 'p-cisco', slug: 'cisco_netacad', display_name: 'Cisco Networking Academy', enabled: true, supported_capabilities: {} },
          ],
        });
      }
      if (url === '/platform-accounts') {
        return Promise.resolve({
          data: [
            {
              id: 'pa-1',
              student_id: 'stu-1',
              platform_id: 'p-thm',
              platform_name: 'TryHackMe',
              external_username: 'dharun_sec',
              verification_status: 'verified',
              sync_status: 'connected',
              linked_at: '2026-11-01T00:00:00Z',
            },
            {
              id: 'pa-2',
              student_id: 'stu-1',
              platform_id: 'p-htb',
              platform_name: 'Hack The Box',
              external_username: 'dharun_htb',
              verification_status: 'awaiting',
              sync_status: 'awaiting_verification',
              linked_at: '2026-11-01T00:00:00Z',
            },
            {
              id: 'pa-3',
              student_id: 'stu-2',
              platform_id: 'p-thm',
              platform_name: 'TryHackMe',
              external_username: 'santhosh_p',
              verification_status: 'verified',
              sync_status: 'connected',
              linked_at: '2026-11-02T00:00:00Z',
            },
          ],
        });
      }
      if (url.startsWith('/students')) {
        return Promise.resolve({
          data: {
            total: 2,
            page: 1,
            page_size: 100,
            items: [
              {
                id: 'stu-1',
                register_number: '731622CSR021',
                full_name: 'Dharun Kumar S',
                institutional_email: '731622csr021@nandhaengg.edu.in',
                academic_year: 3,
                section: 'A',
                department_id: 'dept-1',
                is_active: true,
                mentor_name: 'Prof. Priya K',
                created_at: '2026-06-01T00:00:00Z',
                updated_at: '2026-06-01T00:00:00Z',
              },
              {
                id: 'stu-2',
                register_number: '731623CSR089',
                full_name: 'Santhosh Kumar P',
                institutional_email: '731623csr089@nandhaengg.edu.in',
                academic_year: 2,
                section: 'A',
                department_id: 'dept-1',
                is_active: true,
                mentor_name: 'Prof. Anand Kumar',
                created_at: '2026-06-01T00:00:00Z',
                updated_at: '2026-06-01T00:00:00Z',
              },
            ],
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
  });

  it('cross-checks every platform, student, and academic year with live year filtering', async () => {
    const user = userEvent.setup();
    renderAnalytics();

    expect(await screen.findByText(/Platform × Student × Year Cross-Check Matrix/i)).toBeInTheDocument();

    const table = screen.getByRole('table', { name: /Platform student year cross-check matrix/i });
    expect(within(table).getByText('Dharun Kumar S')).toBeInTheDocument();
    expect(within(table).getByText('Santhosh Kumar P')).toBeInTheDocument();
    expect(within(table).getByText('dharun_sec')).toBeInTheDocument();
    expect(within(table).getByText('dharun_htb')).toBeInTheDocument();
    expect(within(table).getAllByText('Missing').length).toBeGreaterThanOrEqual(3);

    // Filter down to Year 3 cohort only (click the Year 3 filter pill)
    await user.click(screen.getAllByRole('button', { name: /Year 3/i })[0]);
    expect(within(table).getByText('Dharun Kumar S')).toBeInTheDocument();
    expect(within(table).queryByText('Santhosh Kumar P')).not.toBeInTheDocument();
  });
});
