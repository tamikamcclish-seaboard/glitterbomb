import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext, type AuthContextValue } from '../../../auth/AuthContext';
import { LoginPage } from '../../../components/login/LoginPage';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

function renderLogin(
  authOverrides?: Partial<AuthContextValue>,
  initialRoute = '/login',
) {
  const authValue: AuthContextValue = {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    ...authOverrides,
  };

  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <LoginPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'location', {
      writable: true,
      value: { ...window.location, href: '' },
    });
  });

  it('renders StarLog branding text', () => {
    renderLogin();

    expect(screen.getByText('STARLOG')).toBeInTheDocument();
    expect(screen.getByText('Seaboard Foods')).toBeInTheDocument();
    expect(screen.getByText('Time Tracking Application')).toBeInTheDocument();
  });

  it('renders "Sign in with Microsoft" button', () => {
    renderLogin();

    expect(
      screen.getByRole('button', { name: /Sign in with Microsoft/i }),
    ).toBeInTheDocument();
  });

  it('button navigates to /.auth/login/aad on click', () => {
    renderLogin();

    const button = screen.getByRole('button', { name: /Sign in with Microsoft/i });
    fireEvent.click(button);

    expect(window.location.href).toBe('/.auth/login/aad?post_login_redirect_uri=/dashboard');
  });

  it('shows error alert when ?error= query param is present', () => {
    renderLogin(undefined, '/login?error=Access%20Denied');

    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('redirects to /dashboard when already authenticated', () => {
    renderLogin({ isAuthenticated: true, isLoading: false });

    expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
  });

  it('does not redirect while still loading', () => {
    renderLogin({ isAuthenticated: false, isLoading: true });

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(screen.getByText('STARLOG')).toBeInTheDocument();
  });

  it('renders footer copyright text', () => {
    renderLogin();

    expect(
      screen.getByText(/© 2026 Seaboard Foods\. All rights reserved\./),
    ).toBeInTheDocument();
  });

  it('renders "Powered by Entra ID SSO" text', () => {
    renderLogin();

    expect(screen.getByText('Powered by Entra ID SSO')).toBeInTheDocument();
  });
});
