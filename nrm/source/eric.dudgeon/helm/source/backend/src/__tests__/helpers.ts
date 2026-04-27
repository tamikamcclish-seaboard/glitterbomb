export function mockSWAHeader(email: string, roles: string[] = ['authenticated']): string {
  const principal = {
    identityProvider: 'aad',
    userId: 'test-user-id',
    userDetails: email,
    userRoles: roles,
    claims: [
      { typ: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress', val: email },
      { typ: 'name', val: 'Test User' },
    ],
  };
  return Buffer.from(JSON.stringify(principal)).toString('base64');
}

/** Standard test admin user returned by resolveHelmUser middleware */
export const testAdminUser = {
  id: 1,
  email: 'admin@seaboard.com',
  firstName: 'Test',
  lastName: 'Admin',
  role: 'ADMIN',
  segmentId: null,
  departmentId: null,
  isActive: true,
  systemAdmin: true,
  investmentAdmin: false,
};

/** Standard test viewer user with restricted access */
export const testViewerUser = {
  id: 2,
  email: 'viewer@seaboard.com',
  firstName: 'Test',
  lastName: 'Viewer',
  role: 'VIEWER',
  segmentId: 1,
  departmentId: 1,
  isActive: true,
  systemAdmin: false,
  investmentAdmin: false,
};

/** Standard test requestor user */
export const testRequestorUser = {
  id: 3,
  email: 'requestor@seaboard.com',
  firstName: 'Test',
  lastName: 'Requestor',
  role: 'REQUESTOR',
  segmentId: 1,
  departmentId: 1,
  isActive: true,
  systemAdmin: false,
  investmentAdmin: false,
};

/** Standard test finance user */
export const testFinanceUser = {
  id: 4,
  email: 'finance@seaboard.com',
  firstName: 'Test',
  lastName: 'Finance',
  role: 'FINANCE',
  segmentId: null,
  departmentId: null,
  isActive: true,
  systemAdmin: false,
  investmentAdmin: false,
};
