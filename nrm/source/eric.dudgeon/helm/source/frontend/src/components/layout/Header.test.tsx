import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import Header from './Header';
import { renderWithProviders } from '../../test/renderWithRouter';

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    helmUser: {
      id: 1,
      email: 'admin@seaboardfoods.com',
      firstName: 'Test',
      lastName: 'Admin',
      role: 'admin',
      segmentId: null,
      isAdmin: true,
    },
    swaUser: {
      identityProvider: 'aad',
      userId: 'abc123',
      userDetails: 'admin@seaboardfoods.com',
      userRoles: ['authenticated'],
      claims: [],
    },
    loading: false,
    logout: vi.fn(),
  }),
}));

describe('Header', () => {
  const mockToggle = vi.fn();

  it('renders without crashing', () => {
    renderWithProviders(<Header onToggleSidebar={mockToggle} />);
    expect(screen.getByText('HELM')).toBeInTheDocument();
  });

  it('shows Capital Planning subtitle', () => {
    renderWithProviders(<Header onToggleSidebar={mockToggle} />);
    expect(screen.getByText('Capital Planning')).toBeInTheDocument();
  });

  it('displays the user name', () => {
    renderWithProviders(<Header onToggleSidebar={mockToggle} />);
    expect(screen.getByText('Test Admin')).toBeInTheDocument();
  });

  it('renders user initials in avatar', () => {
    renderWithProviders(<Header onToggleSidebar={mockToggle} />);
    expect(screen.getByText('TA')).toBeInTheDocument();
  });
});
