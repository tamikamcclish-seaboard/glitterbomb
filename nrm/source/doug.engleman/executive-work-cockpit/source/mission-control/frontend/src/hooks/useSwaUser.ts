import { useUser } from '../auth/UserProvider';
import type { CurrentUser } from '../auth/swaAuth';

/**
 * Returns the authenticated user from UserContext.
 * Asserts user is non-null — only valid inside a route protected by UserProvider.
 */
export function useSwaUser(): CurrentUser {
  const { user } = useUser();
  if (!user) {
    throw new Error('useSwaUser called before authentication resolved');
  }
  return user;
}

/**
 * Returns true if the current user has the specified role.
 */
export function useHasRole(role: string): boolean {
  const { user } = useUser();
  return user?.roles.some(r => r.toLowerCase() === role.toLowerCase()) ?? false;
}
