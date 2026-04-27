import type { ReactNode } from 'react';
import { useAuth } from './useAuth';
import type { UserRole } from '../types';

interface AuthorizedProps {
  minimumRole?: UserRole;
  roles?: UserRole[];
  children: ReactNode;
  fallback?: ReactNode;
}

const ROLE_HIERARCHY: Record<UserRole, number> = {
  Resource: 0,
  Manager: 1,
  Admin: 2,
};

export function Authorized({
  minimumRole,
  roles,
  children,
  fallback = null,
}: AuthorizedProps) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;

  if (!isAuthenticated || !user) return <>{fallback}</>;

  const userRole = user.role as UserRole;

  if (roles && !roles.includes(userRole)) {
    return <>{fallback}</>;
  }

  if (minimumRole && ROLE_HIERARCHY[userRole]! < ROLE_HIERARCHY[minimumRole]!) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
