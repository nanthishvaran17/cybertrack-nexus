import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import PlatformsPage from '@/pages/PlatformsPage';
import api from '@/lib/api';

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn(),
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
    hasRole: (...roles: string[]) => roles.includes('hod'),
  }),
}));

const MOCK_PLATFORMS = [
  {
    id: 'plat-1',
    slug: 'cisco_netacad',
    display_name: 'Cisco Networking Academy',
    enabled: true,
    website_url: 'https://www.netacad.com',
    supported_capabilities: {
      api_sync: false,
      manual_certificate_upload: true,
      notes: 'No public API available. Students upload certificates manually.',
    },
  },
];

const MOCK_ACCOUNTS = [
  {
    id: 'acc-1',
    student_id: 'stu-1',
    student_name: 'Dharun Kumar S',
    register_number: '731622CSR021',
    platform_id: 'plat-1',
    platform_name: 'Cisco Networking Academy',
    external_username: '731622csr021@nandhaengg.edu.in',
    verification_status: 'verified',
    sync_status: 'connected',
    linked_at: '2026-12-01T00:00:00Z',
  },
];

function renderPlatforms() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <PlatformsPage />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

describe('PlatformsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.get as ReturnType<typeof vi.fn>).mockImplementation((url: string) => {
      if (url === '/platforms') return Promise.resolve({ data: MOCK_PLATFORMS });
      if (url === '/platform-accounts') return Promise.resolve({ data: MOCK_ACCOUNTS });
      if (url.startsWith('/students')) {
        return Promise.resolve({
          data: {
            total: 1,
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
              },
            ],
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
  });

  it('does not render string notes as a capability badge and triggers real sync/link requests', async () => {
    const user = userEvent.setup();
    (api.post as ReturnType<typeof vi.fn>).mockImplementation((url: string) => {
      if (url === '/platforms/plat-1/sync') {
        return Promise.resolve({
          data: {
            platform_id: 'plat-1',
            platform_name: 'Cisco Networking Academy',
            accounts_synced: 1,
            synced_at: '2026-12-12T06:00:00Z',
          },
        });
      }
      if (url === '/platform-accounts') {
        return Promise.resolve({
          data: {
            id: 'acc-2',
            student_id: 'stu-1',
            student_name: 'Dharun Kumar S',
            register_number: '731622CSR021',
            platform_id: 'plat-1',
            platform_name: 'Cisco Networking Academy',
            external_username: 'dharun_netacad',
            verification_status: 'awaiting',
            sync_status: 'awaiting_verification',
            linked_at: '2026-12-12T06:00:00Z',
          },
        });
      }
      return Promise.reject(new Error(`Unexpected POST ${url}`));
    });

    renderPlatforms();

    expect(await screen.findByText('Cisco Networking Academy')).toBeInTheDocument();
    expect(screen.getByText('Certificate Upload')).toBeInTheDocument();
    expect(screen.queryByText(/^notes$/i)).not.toBeInTheDocument();
    expect(screen.getByText('Dharun Kumar S')).toBeInTheDocument();

    // Sync triggers POST /platforms/:id/sync
    await user.click(screen.getByRole('button', { name: /Sync Cisco Networking Academy/i }));
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/platforms/plat-1/sync');
    });
    expect(await screen.findByText(/Synced 1 account for Cisco Networking Academy/i)).toBeInTheDocument();

    // Open Link modal and verify full-viewport backdrop, platform-aware placeholder, and submit
    await user.click(screen.getByRole('button', { name: /Link Student Account/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog.parentElement?.className).not.toContain('space-y-');

    await user.click(screen.getByRole('button', { name: /Target Platform/i }));
    await user.click(screen.getByRole('option', { name: /Cisco Networking Academy/i }));
    expect(screen.getByLabelText(/Public Profile URL/i)).toHaveAttribute(
      'placeholder',
      'https://www.netacad.com/profile'
    );

    await user.click(screen.getByRole('button', { name: /Enrolled Student/i }));
    await user.click(screen.getByRole('option', { name: /731622CSR021 — Dharun Kumar S/i }));

    await user.type(screen.getByLabelText(/Platform Username \/ Handle/i), 'dharun_netacad');
    await user.click(screen.getByRole('button', { name: /^Link Account$/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/platform-accounts', {
        student_id: 'stu-1',
        platform_id: 'plat-1',
        external_username: 'dharun_netacad',
        profile_url: null,
      });
    });
  });

  it('closes link modal on Escape and displays platform-specific policy badge', async () => {
    const user = userEvent.setup();
    renderPlatforms();

    await user.click(await screen.findByRole('button', { name: /Link Student Account/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Target Platform/i }));
    await user.click(screen.getByRole('option', { name: /Cisco Networking Academy/i }));
    expect(screen.getByText('Faculty Review')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('enriches linked accounts from student directory without duplicating external_username when student_name is absent', async () => {
    (api.get as ReturnType<typeof vi.fn>).mockImplementation((url: string) => {
      if (url === '/platforms') return Promise.resolve({ data: MOCK_PLATFORMS });
      if (url === '/platform-accounts') {
        return Promise.resolve({
          data: [
            {
              id: 'acc-raw',
              student_id: 'stu-1',
              platform_id: 'plat-1',
              platform_name: 'Cisco Networking Academy',
              external_username: '731622csr021@nandhaengg.edu.in',
              verification_status: 'verified',
              sync_status: 'connected',
              linked_at: '2026-12-01T00:00:00Z',
            },
          ],
        });
      }
      if (url.startsWith('/students')) {
        return Promise.resolve({
          data: {
            total: 1,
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
              },
            ],
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderPlatforms();

    expect(await screen.findByText('Dharun Kumar S')).toBeInTheDocument();
    expect(screen.getByText(/731622CSR021 · 731622csr021@nandhaengg\.edu\.in/)).toBeInTheDocument();
    expect(screen.getByText('1 linked')).toBeInTheDocument();
  });
});
