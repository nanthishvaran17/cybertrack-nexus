import { describe, it, expect } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import NotFoundPage from '@/pages/NotFoundPage';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';

describe('CyberTrack Nexus Core Enhancements', () => {
  it('renders custom 404 page with semantic H1 and diagnostic terminal', () => {
    render(
      <BrowserRouter>
        <NotFoundPage />
      </BrowserRouter>
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Node Not Located/i);
    expect(screen.getByText(/Return to Overview/i)).toBeInTheDocument();
    expect(screen.getByText(/Student Directory/i)).toBeInTheDocument();
  });

  it('renders breadcrumbs navigation bar and navigates home from subpages', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/students']}>
        <Breadcrumbs />
        <Routes>
          <Route path="/" element={<div>Overview Root</div>} />
          <Route path="/students" element={<div>Students Route</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('navigation', { name: /Breadcrumb/i })).toBeInTheDocument();
    expect(screen.getByText('Students')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Overview Home/i }));
    expect(screen.getByText('Overview Root')).toBeInTheDocument();
    expect(screen.getByText('Overview')).toBeInTheDocument();
  });
});
