import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Typography } from '@mui/material';
import { sessionService } from '../services/sessionService';
import { SessionContext } from './SessionContext';

interface SessionProviderProps {
  children: ReactNode;
}

export function SessionProvider({ children }: SessionProviderProps) {
  const navigate = useNavigate();
  const [activeRole, setActiveRoleState] = useState<string | null>(null);
  const [eligibleRoles, setEligibleRoles] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [noRolesError, setNoRolesError] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await sessionService.getRoles();
        const roles = data.roles;
        setEligibleRoles(roles);

        if (roles.length === 0) {
          setNoRolesError(true);
          setIsLoading(false);
        } else if (roles.length === 1) {
          await sessionService.setRole(roles[0]);
          setActiveRoleState(roles[0]);
          setIsLoading(false);
          navigate('/');
        } else {
          setIsLoading(false);
          navigate('/select-role');
        }
      } catch {
        if (import.meta.env.DEV) {
          const mockRoles = ['Admin', 'Member', 'Viewer'];
          setEligibleRoles(mockRoles);
          try {
            await sessionService.setRole('Admin');
          } catch {
            // Backend may also be down in dev — continue with mock state
          }
          setActiveRoleState('Admin');
          setIsLoading(false);
          navigate('/');
        } else {
          setIsLoading(false);
        }
      }
    };

    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setRole = async (role: string) => {
    await sessionService.setRole(role);
    setActiveRoleState(role);
  };

  if (noRolesError) {
    return (
      <Typography
        variant="body1"
        color="error"
        sx={{ p: 4, textAlign: 'center' }}
      >
        You are not a member of any project. Contact an administrator.
      </Typography>
    );
  }

  return (
    <SessionContext.Provider value={{ activeRole, eligibleRoles, setRole, isLoading }}>
      {children}
    </SessionContext.Provider>
  );
}
