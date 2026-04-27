import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext, type AuthContextValue } from '../../../auth/AuthContext';
import { SidebarNav } from '../../../components/layout/SidebarNav';
import type { StarLogUser } from '../../../auth/swaAuth';

function makeUser(role: string): StarLogUser {
  return {
    displayName: `${role} User`,
    email: `${role.toLowerCase()}@test.com`,
    userId: `${role.toLowerCase()}-1`,
    role,
    initials: role.slice(0, 2).toUpperCase(),
  };
}

function renderNav(
  role: string,
  collapsed = false,
  initialPath = '/',
) {
  const authValue: AuthContextValue = {
    user: makeUser(role),
    isAuthenticated: true,
    isLoading: false,
  };

  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialPath]}>
        <SidebarNav collapsed={collapsed} />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('SidebarNav', () => {
  it('Resource role sees Dashboard, Time Entry, Reports only', () => {
    renderNav('Resource');

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Time Entry')).toBeInTheDocument();
    expect(screen.getByText('Reports')).toBeInTheDocument();
    expect(screen.queryByText('Team Dashboard')).not.toBeInTheDocument();
    expect(screen.queryByText('Administration')).not.toBeInTheDocument();
  });

  it('Manager role sees above plus Team Dashboard', () => {
    renderNav('Manager');

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Time Entry')).toBeInTheDocument();
    expect(screen.getByText('Reports')).toBeInTheDocument();
    expect(screen.getByText('Team Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Administration')).not.toBeInTheDocument();
  });

  it('Admin role sees all items including Administration', () => {
    renderNav('Admin');

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Time Entry')).toBeInTheDocument();
    expect(screen.getByText('Reports')).toBeInTheDocument();
    expect(screen.getByText('Team Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Administration')).toBeInTheDocument();
    expect(screen.getByText('Email Preview')).toBeInTheDocument();
  });

  it('highlights active item based on current route', () => {
    renderNav('Admin', false, '/time-entry');

    const timeEntryButton = screen.getByText('Time Entry').closest(
      '.MuiListItemButton-root',
    );
    expect(timeEntryButton).toHaveClass('Mui-selected');

    const dashboardButton = screen.getByText('Dashboard').closest(
      '.MuiListItemButton-root',
    );
    expect(dashboardButton).not.toHaveClass('Mui-selected');
  });

  it('collapsed mode hides text labels', () => {
    renderNav('Admin', true);

    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
    expect(screen.queryByText('Time Entry')).not.toBeInTheDocument();
    expect(screen.queryByText('Reports')).not.toBeInTheDocument();
    expect(screen.queryByText('Administration')).not.toBeInTheDocument();
  });
});
