import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material';
import theme from '../../theme';
import SidebarNav from '../../components/layout/SidebarNav';

// Mock useAuth
vi.mock('../../auth/AuthContext', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '../../auth/AuthContext';

const renderWithProviders = () => {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <SidebarNav />
      </MemoryRouter>
    </ThemeProvider>
  );
};

describe('SidebarNav', () => {
  it('shows all nav items for HRAdmin', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { id: '1', name: 'Admin', email: 'a@test.com', roles: ['HRAdmin'] },
      loading: false,
      error: null,
      logout: vi.fn(),
    });

    renderWithProviders();

    expect(screen.getByText('Dashboard')).toBeDefined();
    expect(screen.getByText('Recognition Events')).toBeDefined();
    expect(screen.getByText('Rewards')).toBeDefined();
    expect(screen.getByText('Card Queue')).toBeDefined();
    expect(screen.getByText('Payroll Exports')).toBeDefined();
    expect(screen.getByText('Budgets')).toBeDefined();
    expect(screen.getByText('Reports')).toBeDefined();
    expect(screen.getByText('Configuration')).toBeDefined();
    expect(screen.getByText('Team Calendar')).toBeDefined();
  });

  it('shows only Manager-accessible items for Manager role', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { id: '2', name: 'Mgr', email: 'm@test.com', roles: ['Manager'] },
      loading: false,
      error: null,
      logout: vi.fn(),
    });

    renderWithProviders();

    expect(screen.getByText('Team Calendar')).toBeDefined();
    expect(screen.queryByText('Dashboard')).toBeNull();
    expect(screen.queryByText('Configuration')).toBeNull();
    expect(screen.queryByText('Card Queue')).toBeNull();
  });

  it('shows Payroll-accessible items for Payroll role', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { id: '3', name: 'Pay', email: 'p@test.com', roles: ['Payroll'] },
      loading: false,
      error: null,
      logout: vi.fn(),
    });

    renderWithProviders();

    expect(screen.getByText('Payroll Exports')).toBeDefined();
    expect(screen.getByText('Reports')).toBeDefined();
    expect(screen.queryByText('Dashboard')).toBeNull();
    expect(screen.queryByText('Rewards')).toBeNull();
  });

  it('shows nothing for unauthenticated user', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      loading: false,
      error: null,
      logout: vi.fn(),
    });

    renderWithProviders();

    expect(screen.queryByText('Dashboard')).toBeNull();
    expect(screen.queryByText('Team Calendar')).toBeNull();
  });
});
