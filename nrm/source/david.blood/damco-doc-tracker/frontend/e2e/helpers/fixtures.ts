import { type Page } from '@playwright/test';

/** Mock user with full (manager) permissions */
export const MANAGER_USER = {
  displayName: 'Test Manager',
  email: 'manager@seaboardfoods.com',
  initials: 'TM',
};

export const MANAGER_PERMISSIONS = {
  permissions: ['read', 'create', 'update-status', 'comment'],
};

/** Mock SWA auth principal for getSwaUser() */
export const SWA_CLIENT_PRINCIPAL = {
  clientPrincipal: {
    identityProvider: 'aad',
    userId: 'abc123',
    userDetails: 'manager@seaboardfoods.com',
    userRoles: ['authenticated', 'anonymous'],
    claims: [
      { typ: 'name', val: 'Test Manager' },
      { typ: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress', val: 'manager@seaboardfoods.com' },
    ],
  },
};

/** Sample document list */
export const MOCK_DOCUMENTS = [
  {
    id: 1,
    name: 'Security Policy v2',
    documentType: 'Policy',
    currentStatus: 'Under Review',
    updatedAt: '2026-04-05T10:00:00Z',
  },
  {
    id: 2,
    name: 'API Requirements',
    documentType: 'Requirement',
    currentStatus: 'Feedback Sent',
    updatedAt: '2026-04-03T14:30:00Z',
  },
  {
    id: 3,
    name: 'UI Prototype',
    documentType: 'Prototype',
    currentStatus: 'Received',
    updatedAt: '2026-04-07T09:15:00Z',
  },
];

/** Sample document detail */
export const MOCK_DOCUMENT_DETAIL = {
  id: 1,
  name: 'Security Policy v2',
  documentType: 'Policy',
  dateReceived: '2026-04-01',
  notes: 'Initial security policy draft from Damco.',
  currentStatus: 'Under Review',
  createdAt: '2026-04-01T08:00:00Z',
  createdBy: 'Test Manager',
  updatedAt: '2026-04-05T10:00:00Z',
  statusHistory: [
    { id: 1, status: 'Received', changedBy: 'Test Manager', changedAt: '2026-04-01T08:00:00Z', comment: null },
    { id: 2, status: 'Under Review', changedBy: 'Test Manager', changedAt: '2026-04-05T10:00:00Z', comment: null },
  ],
  comments: [
    { id: 1, body: 'Please review the security section.', authorName: 'Test Manager', authorEmail: 'manager@seaboardfoods.com', createdAt: '2026-04-05T11:00:00Z' },
  ],
};

/** Sample report metrics */
export const MOCK_REPORT_METRICS = {
  avgResponseTimeDays: 3,
  totalDocuments: 12,
  agingDocumentCount: 2,
  statusBreakdown: [
    { status: 'Received', count: 3 },
    { status: 'Under Review', count: 4 },
    { status: 'Feedback Sent', count: 2 },
    { status: 'Response Received', count: 2 },
    { status: 'Closed', count: 1 },
  ],
  agingDocuments: [
    { id: 2, name: 'API Requirements', documentType: 'Requirement', currentStatus: 'Feedback Sent', daysAging: 5 },
    { id: 4, name: 'Test Plan Q2', documentType: 'Test Plan', currentStatus: 'Feedback Sent', daysAging: 3 },
  ],
};

/** Aging notification response */
export const MOCK_AGING_NOTIFICATION = {
  agingCount: 2,
  thresholdDays: 2,
  agingDocuments: [
    { id: 2, name: 'API Requirements', documentType: 'Requirement', currentStatus: 'Feedback Sent', daysAging: 5 },
    { id: 4, name: 'Test Plan Q2', documentType: 'Test Plan', currentStatus: 'Feedback Sent', daysAging: 3 },
  ],
};

/** No aging notification */
export const MOCK_NO_AGING = {
  agingCount: 0,
  thresholdDays: 2,
  agingDocuments: [],
};

/**
 * Intercept all common auth routes so the SPA boots without a real backend.
 */
export async function mockAuthRoutes(page: Page) {
  await page.route('**/.auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(SWA_CLIENT_PRINCIPAL),
    });
  });

  await page.route('**/api/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MANAGER_USER),
    });
  });

  await page.route('**/api/me/permissions', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MANAGER_PERMISSIONS),
    });
  });
}
