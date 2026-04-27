import type { ReactNode } from 'react';
import { useAuthorization } from './useAuthorization';

interface AuthorizedProps {
  action: string;
  children: ReactNode;
  fallback?: ReactNode;
}

export function Authorized({ action, children, fallback = null }: AuthorizedProps) {
  const { can, loading } = useAuthorization();

  if (loading) return null;
  if (!can(action)) return <>{fallback}</>;
  return <>{children}</>;
}
