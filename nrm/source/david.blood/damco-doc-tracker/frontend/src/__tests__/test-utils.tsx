import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material';
import { MemoryRouter } from 'react-router-dom';
import theme from '../theme';

// Mock user context
const mockUser = { displayName: 'Test User', email: 'test@example.com', initials: 'TU' };

vi.mock('../auth/UserProvider', () => ({
  useCurrentUser: () => mockUser,
  UserProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('../auth/AuthorizationContext', () => ({
  useAuthorizationContext: () => ({ permissions: ['read', 'create', 'update-status', 'comment'], loading: false }),
  AuthorizationProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

export function renderWithProviders(ui: ReactNode, { route = '/' } = {}) {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </ThemeProvider>
  );
}

export { mockUser };
