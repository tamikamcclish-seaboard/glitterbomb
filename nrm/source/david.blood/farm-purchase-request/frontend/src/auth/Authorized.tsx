import type { ReactNode } from 'react';
import { useAuthorization } from './AuthorizationContext';

interface AuthorizedProps {
  action: string;
  resource?: string;
  children: ReactNode;
  fallback?: ReactNode;
}

export function Authorized({ action, resource, children, fallback = null }: AuthorizedProps) {
  const { can, loading } = useAuthorization();

  if (loading) return null;
  if (!can(action, resource)) return <>{fallback}</>;
  return <>{children}</>;
}
