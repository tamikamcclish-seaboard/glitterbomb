import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material';
import theme from '../../theme';
import GradientHeader from '../../components/layout/GradientHeader';

vi.mock('../../auth/AuthContext', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '../../auth/AuthContext';

const renderHeader = () => {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <GradientHeader />
      </MemoryRouter>
    </ThemeProvider>
  );
};

describe('GradientHeader', () => {
  it('renders Seaboard Foods branding', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { id: '1', name: 'Test User', email: 'test@test.com', roles: ['HRAdmin'] },
      loading: false,
      error: null,
      logout: vi.fn(),
    });

    renderHeader();

    expect(screen.getByText('Seaboard Foods')).toBeDefined();
    expect(screen.getByText('Employee Recognition')).toBeDefined();
  });

  it('displays user name and avatar when authenticated', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { id: '1', name: 'Jane HR', email: 'jane@test.com', roles: ['HRAdmin'] },
      loading: false,
      error: null,
      logout: vi.fn(),
    });

    renderHeader();

    expect(screen.getByText('Jane HR')).toBeDefined();
    expect(screen.getByText('J')).toBeDefined(); // Avatar initial
  });

  it('does not display user info when not authenticated', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      loading: false,
      error: null,
      logout: vi.fn(),
    });

    renderHeader();

    expect(screen.getByText('Seaboard Foods')).toBeDefined();
    expect(screen.queryByText('Jane HR')).toBeNull();
  });
});
