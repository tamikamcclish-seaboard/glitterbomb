import { useEffect, useState, type ReactNode } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { fetchCurrentUser } from './swaAuth';
import { UserContext } from './UserContext';
import type { AuthUser } from './types';

interface UserProviderProps {
  children: ReactNode;
}

export function UserProvider({ children }: UserProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCurrentUser().then((resolved) => {
      if (resolved === null && !import.meta.env.DEV) {
        window.location.href = '/.auth/login/aad?post_login_redirect_uri=/';
        return;
      }
      setUser(resolved);
      setIsLoading(false);
    });
  }, []);

  if (isLoading) {
    return (
      <Box
        display="flex"
        alignItems="center"
        justifyContent="center"
        minHeight="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <UserContext.Provider value={{ user, isLoading }}>
      {children}
    </UserContext.Provider>
  );
}
