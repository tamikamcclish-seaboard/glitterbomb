import { useContext } from 'react';
import { UserContext } from '../auth/UserProvider';

export function useAuth() {
  return useContext(UserContext);
}
