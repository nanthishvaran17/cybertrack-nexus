import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import AuditPage from '@/pages/AuditPage';
import CertificationsPage from '@/pages/CertificationsPage';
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
      display_name: 'Department HOD',
      roles: ['hod'],
      is_active: true,
    },
    hasRole: (...roles: string[]) => roles.includes('hod'),
  }),
}));

function renderWithProviders(node: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <BrowserRouter>{node}</BrowserRouter>
    </QueryClientProvider>
  );
}

describe('AuditPage & CertificationsPage Backend Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('AuditPage fetches real audit entries and verifies chain via POST /audit/verify-chain', async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        total_events: 1,
        unique_actors: 1,
        integrity_pct: 100.0,
        items: [
          {
            id: 'aud-1',
            timestamp: '2026-12-12T08:00:00Z',
            actor_name: 'Department HOD',
            actor_role: 'HOD',
            action: 'AUTH_LOGIN',
            entity_type: 'User',
            entity_id: 'hod-1',
            ip_address: '127.0.0.1',
            status: 'success',
            details: { role: 'hod' },
          },
        ],
      },
    });
    (api.post as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        verified: true,
        checked_blocks: 1,
        root_digest: 'SHA256:abc123def456',
        verified_at: '2026-12-12T08:05:00Z',
      },
    });

    const user = userEvent.setup();
    renderWithProviders(<AuditPage />);

    expect(await screen.findByText('AUTH_LOGIN')).toBeInTheDocument();
    expect(screen.getByText('Department HOD')).toBeInTheDocument();

    const verifyBtn = screen.getByRole('button', { name: /verify cryptographic integrity/i });
    await user.click(verifyBtn);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/audit/verify-chain');
      expect(screen.getByText(/Merkle Audit Chain Validated: 1 blocks verified/i)).toBeInTheDocument();
    });
  });

  it('CertificationsPage loads backend certificates and registers a new credential', async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: [
        {
          id: 'cert-1',
          student_id: 'stu-1',
          student_name: 'Dharun Kumar S',
          register_number: '731622CSR021',
          year: 3,
          section: 'A',
          title: 'Pre-Security Learning Path',
          issuer: 'TryHackMe',
          credential_id: 'THM-PRESEC-948123',
          issue_date: '2026-10-14',
          verification_status: 'awaiting',
        },
      ],
    });
    (api.post as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: 'cert-2',
        student_id: 'stu-1',
        student_name: 'Dharun Kumar S',
        register_number: '731622CSR021',
        year: 3,
        section: 'A',
        title: 'Security+ (SY0-701)',
        issuer: 'TryHackMe',
        credential_id: 'COMP-SEC-101',
        issue_date: '2026-12-12',
        verification_status: 'awaiting',
      },
    });

    const user = userEvent.setup();
    renderWithProviders(<CertificationsPage />);

    expect(await screen.findByText('Pre-Security Learning Path')).toBeInTheDocument();
    expect(screen.getByText('THM-PRESEC-948123')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /register credential/i }));
    await user.type(screen.getByPlaceholderText('e.g. 731621CSR008'), '731622CSR021');
    await user.type(screen.getByPlaceholderText(/CompTIA Security\+/i), 'Security+ (SY0-701)');
    await user.type(screen.getByPlaceholderText('e.g. THM-PRESEC-948123'), 'COMP-SEC-101');
    await user.click(screen.getAllByRole('button', { name: /register credential/i }).pop()!);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/certificates', {
        register_number: '731622CSR021',
        title: 'Security+ (SY0-701)',
        issuer: 'TryHackMe',
        credential_id: 'COMP-SEC-101',
      });
    });
  });
});
