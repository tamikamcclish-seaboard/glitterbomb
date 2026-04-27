import { createContext, useContext } from 'react';
import type { AuthUser } from './types';

interface UserContextValue {
  user: AuthUser | null;
  isLoading: boolean;
}

export const UserContext = createContext<UserContextValue>({ user: null, isLoading: true });
export const useUser = () => useContext(UserContext);
