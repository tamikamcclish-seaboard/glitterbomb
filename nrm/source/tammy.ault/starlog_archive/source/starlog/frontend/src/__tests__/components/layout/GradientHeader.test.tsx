import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext, type AuthContextValue } from '../../../auth/AuthContext';
import { GradientHeader } from '../../../components/layout/GradientHeader';
import type { StarLogUser } from '../../../auth/swaAuth';

function renderHeader(user?: StarLogUser) {
  const authValue: AuthContextValue = {
    user: user ?? {
      displayName: 'Jane Smith',
      email: 'jane@test.com',
      userId: 'user-1',
      role: 'Manager',
      initials: 'JS',
    },
    isAuthenticated: true,
    isLoading: false,
  };

  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter>
        <GradientHeader onToggleSidebar={vi.fn()} />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('GradientHeader', () => {
  it('displays the StarLog title', () => {
    renderHeader();

    expect(screen.getByText(/STARLOG/)).toBeInTheDocument();
  });

  it('displays the user display name', () => {
    renderHeader();

    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
  });

  it('shows sign-out option in user menu', () => {
    renderHeader();

    // Open the user menu
    const userMenuButton = screen.getByRole('button', { name: 'User menu' });
    fireEvent.click(userMenuButton);

    expect(screen.getByText('Sign out')).toBeInTheDocument();
  });
});
