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

  it('renders visual showcase, clean sign-in form, and omits demo quick-fill and clutter', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Sign in to your account/i);
    expect(screen.getByLabelText(/Institutional Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Security Passkey/i)).toBeInTheDocument();

    // Instant Demo Access, theme toggle, CSE department label, and unwanted footer lines must not be present
    expect(screen.queryByText(/Instant Demo Access/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Department HOD/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Faculty Mentor/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Switch to (Light|Dark) Mode/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/CSE \(Cyber Security\)/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/TLS 1\.3/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/NAAC A\+ Accredited/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/4-Tier RBAC/i)).not.toBeInTheDocument();

    // HOD and Faculty Mentor highlights are visible
    expect(screen.getByText(/For Head of Department/i)).toBeInTheDocument();
    expect(screen.getByText(/For Faculty Mentors/i)).toBeInTheDocument();

    // Academic Leadership pill has no star/sparkle SVG icon
    const suitePill = screen.getByText(/Academic Leadership & Mentor Suite/i);
    expect(suitePill.querySelector('svg')).toBeNull();

    // Clean institutional copyright renders below the sign-in card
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

    const emailInput = screen.getByLabelText(/Institutional Email/i);
    const pwInput = screen.getByLabelText(/Security Passkey/i) as HTMLInputElement;
    expect(pwInput.type).toBe('password');

    await user.click(screen.getByRole('button', { name: /Show password/i }));
    expect(pwInput.type).toBe('text');

    await user.type(emailInput, 'hod@nandhaengg.edu.in');
    await user.type(pwInput, 'ChangeMe@123');

    await user.click(screen.getByRole('button', { name: /Sign in to Workspace/i }));
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('hod@nandhaengg.edu.in', 'ChangeMe@123');
    });
  });
});
