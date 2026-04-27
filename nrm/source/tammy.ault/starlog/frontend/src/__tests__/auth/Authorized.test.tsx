import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Authorized } from '../../auth/Authorized';
import { AuthContext, type AuthContextValue } from '../../auth/AuthContext';
import type { StarLogUser } from '../../auth/swaAuth';

function renderWithAuth(ui: React.ReactElement, value: AuthContextValue) {
  return render(
    <AuthContext.Provider value={value}>{ui}</AuthContext.Provider>,
  );
}

function makeUser(role: string): StarLogUser {
  return {
    displayName: `${role} User`,
    email: `${role.toLowerCase()}@test.com`,
    userId: `${role.toLowerCase()}-1`,
    role,
    initials: role.slice(0, 2).toUpperCase(),
  };
}

describe('Authorized', () => {
  it('renders children when user role meets minimumRole', () => {
    renderWithAuth(
      <Authorized minimumRole="Resource">
        <div>Protected Content</div>
      </Authorized>,
      { user: makeUser('Admin'), isAuthenticated: true, isLoading: false },
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('shows fallback when role is insufficient', () => {
    renderWithAuth(
      <Authorized minimumRole="Admin" fallback={<div>Access Denied</div>}>
        <div>Admin Content</div>
      </Authorized>,
      { user: makeUser('Resource'), isAuthenticated: true, isLoading: false },
    );

    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
  });

  it('shows fallback when not authenticated', () => {
    renderWithAuth(
      <Authorized minimumRole="Resource" fallback={<div>Please login</div>}>
        <div>Content</div>
      </Authorized>,
      { user: null, isAuthenticated: false, isLoading: false },
    );

    expect(screen.getByText('Please login')).toBeInTheDocument();
    expect(screen.queryByText('Content')).not.toBeInTheDocument();
  });

  it('renders children when user role is in allowed roles list', () => {
    renderWithAuth(
      <Authorized roles={['Manager', 'Admin']}>
        <div>Manager Content</div>
      </Authorized>,
      { user: makeUser('Manager'), isAuthenticated: true, isLoading: false },
    );

    expect(screen.getByText('Manager Content')).toBeInTheDocument();
  });
});
