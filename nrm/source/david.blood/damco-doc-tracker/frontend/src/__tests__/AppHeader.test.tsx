import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

vi.mock('../auth/UserProvider', () => ({
  useCurrentUser: () => ({ displayName: 'Test User', email: 'test@example.com', initials: 'TU' }),
}));

import AppHeader from '../components/AppHeader';

function Wrapper({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

describe('AppHeader', () => {
  it('renders the app title', () => {
    render(<AppHeader />, { wrapper: Wrapper });
    expect(screen.getByText('Damco')).toBeInTheDocument();
    expect(screen.getByText('Document Tracker')).toBeInTheDocument();
  });

  it('renders user initials in avatar', () => {
    render(<AppHeader />, { wrapper: Wrapper });
    expect(screen.getByText('TU')).toBeInTheDocument();
  });

  it('renders user display name', () => {
    render(<AppHeader />, { wrapper: Wrapper });
    expect(screen.getByText('Test User')).toBeInTheDocument();
  });
});
