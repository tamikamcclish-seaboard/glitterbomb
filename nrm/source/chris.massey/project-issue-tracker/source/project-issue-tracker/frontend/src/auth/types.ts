export interface SwaUser {
  clientPrincipal: {
    userId: string;
    userRoles: string[];
    claims: Array<{ typ: string; val: string }>;
    identityProvider: string;
    userDetails: string; // email/UPN
  } | null;
}

export interface AuthUser {
  upn: string;
  displayName: string;
  userId: string;
}
