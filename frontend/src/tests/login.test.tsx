import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '@/pages/LoginPage';

const mockLogin = vi.fn();

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({
    login: mockLogin,
    user: null,
    token: null,
    isLoading: false,
    logout: vi.fn(),
    hasRole: () => false,
  }),
}));

describe('LoginPage', () => {
  beforeEach(() => {
    mockLogin.mockReset();
    localStorage.clear();
  });

  it('renders clean institutional login layout without demo quick-fill or AI badge clutter', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Sign in to your account/i);
    expect(screen.getByLabelText(/Institutional email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument();

    // Unwanted elements must not be present
    expect(screen.queryByText(/Instant Demo Access/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Verified Access/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Campus Portal Live/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Switch to (Light|Dark) Mode/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/CSE \(Cyber Security\)/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/TLS 1\.3/i)).not.toBeInTheDocument();

    // Clean animated showcase, platform chips, and copyright render without boxed clutter
    expect(screen.queryByText(/87%/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/340\+/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/100%/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Department Platform Capabilities/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Student Cyber Growth, Verified\./i)).toBeInTheDocument();
    expect(screen.getAllByText(/TryHackMe/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Nandha Engineering College \(Autonomous\)\. All rights reserved\./i)
    ).toBeInTheDocument();
  });

  it('toggles password visibility and submits typed credentials', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce(undefined);

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    const emailInput = screen.getByLabelText(/Institutional email/i);
    const pwInput = screen.getByLabelText(/^Password$/i) as HTMLInputElement;
    expect(pwInput.type).toBe('password');

    await user.click(screen.getByRole('button', { name: /Show password/i }));
    expect(pwInput.type).toBe('text');

    await user.type(emailInput, 'hod@nandhaengg.edu.in');
    await user.type(pwInput, 'ChangeMe@123');

    await user.click(screen.getByRole('button', { name: /^Sign in$/i }));
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('hod@nandhaengg.edu.in', 'ChangeMe@123');
    });
  });
});
