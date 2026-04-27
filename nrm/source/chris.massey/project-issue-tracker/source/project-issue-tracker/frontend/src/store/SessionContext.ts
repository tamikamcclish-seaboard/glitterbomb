import { createContext, useContext } from 'react';

interface SessionContextValue {
  activeRole: string | null;
  eligibleRoles: string[];
  setRole: (role: string) => Promise<void>;
  isLoading: boolean;
}

export const SessionContext = createContext<SessionContextValue>({
  activeRole: null,
  eligibleRoles: [],
  setRole: async () => {},
  isLoading: true,
});
export const useSession = () => useContext(SessionContext);
