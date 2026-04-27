import { useAuthorizationContext } from './AuthorizationContext';

export function useAuthorization() {
  const { permissions, loading } = useAuthorizationContext();

  const can = (action: string): boolean => {
    return permissions.includes('*') || permissions.includes(action);
  };

  return { can, loading };
}
