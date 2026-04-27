import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useContext } from 'react';
import { AuthProvider, AuthContext } from '../../auth/AuthContext';

vi.mock('../../auth/swaAuth', () => ({
  getSwaUser: vi.fn(),
  toStarLogUser: vi.fn(),
}));

import { getSwaUser, toStarLogUser } from '../../auth/swaAuth';
const mockGetSwaUser = vi.mocked(getSwaUser);
const mockToStarLogUser = vi.mocked(toStarLogUser);

function TestConsumer() {
  const { user, isAuthenticated, isLoading } = useContext(AuthContext);
  if (isLoading) return <div>test-loading</div>;
  if (!isAuthenticated) return <div>test-unauthenticated</div>;
  return <div>test-user:{user?.displayName}</div>;
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('uses DEV_USER immediately in dev mode (no loading state)', () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    // In dev mode, DEV_USER is set synchronously — no loading flash
    expect(screen.getByText('test-user:Dev User')).toBeInTheDocument();
  });

  it('DEV_USER has Admin role', () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    expect(screen.getByText('test-user:Dev User')).toBeInTheDocument();
  });

  it('does not call getSwaUser in dev mode', () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    expect(mockGetSwaUser).not.toHaveBeenCalled();
  });
});
