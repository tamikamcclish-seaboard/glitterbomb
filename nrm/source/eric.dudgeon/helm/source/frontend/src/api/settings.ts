import { apiFetch } from './client';

// Users
export interface UserSummary {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  title: string | null;
  role: string;
  isActive: boolean;
  systemAdmin: boolean;
  lastLoginAt: string | null;
  segment: { id: number; name: string } | null;
  department: { id: number; name: string } | null;
}

export interface UserDetail extends UserSummary {
  visibleSegments: Array<{ segmentId: number; segment: { id: number; name: string } }>;
  groups: Array<{ groupId: number; group: { id: number; name: string } }>;
}

export interface UsersResponse {
  data: UserSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UserFormData {
  email: string;
  firstName: string;
  lastName: string;
  title?: string;
  role: string;
  segmentId?: number;
  departmentId?: number;
  isActive?: boolean;
  visibleSegmentIds?: number[];
}

export async function getUsers(params?: {
  page?: number;
  pageSize?: number;
  role?: string;
  search?: string;
  isActive?: string;
}): Promise<UsersResponse> {
  const p = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') p.set(k, String(v));
    });
  }
  return apiFetch(`/settings/users?${p}`);
}

export async function getUser(id: number): Promise<UserDetail> {
  return apiFetch(`/settings/users/${id}`);
}

export async function createUser(data: UserFormData): Promise<UserDetail> {
  return apiFetch('/settings/users', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateUser(id: number, data: UserFormData): Promise<UserDetail> {
  return apiFetch(`/settings/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function toggleUserActive(id: number): Promise<{ id: number; isActive: boolean }> {
  return apiFetch(`/settings/users/${id}/toggle`, { method: 'POST' });
}

// Reminder Settings
export async function getReminderSettings(): Promise<Record<string, unknown>> {
  return apiFetch('/settings/reminders');
}

export async function updateReminderSettings(data: Record<string, unknown>): Promise<Record<string, unknown>> {
  return apiFetch('/settings/reminders', { method: 'PUT', body: JSON.stringify(data) });
}

// Audit Log
export interface AuditEntry {
  id: number;
  action: string;
  entityType: string;
  entityId: number | null;
  oldValues: string | null;
  newValues: string | null;
  ipAddress: string | null;
  createdAt: string;
  user: { firstName: string; lastName: string } | null;
}

export interface AuditResponse {
  data: AuditEntry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getAuditLog(params?: {
  page?: number;
  pageSize?: number;
  action?: string;
  entityType?: string;
}): Promise<AuditResponse> {
  const p = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') p.set(k, String(v));
    });
  }
  return apiFetch(`/settings/audit-log?${p}`);
}

// Approval Routes
export interface ApprovalStep {
  id?: number;
  stepOrder: number;
  stepName: string;
  approvalMode: string;
  isRequired: boolean;
  approverDescription: string | null;
}

export interface ApprovalThreshold {
  id?: number;
  minAmount: number;
  maxAmount: number | null;
  requiredStep: number;
  description: string | null;
}

export interface ApprovalRoute {
  id: number;
  name: string;
  description: string | null;
  segmentId: number | null;
  segment: { id: number; name: string } | null;
  isActive: boolean;
  changeTolerance: number | null;
  steps: ApprovalStep[];
  thresholds: ApprovalThreshold[];
}

export interface ApprovalRouteFormData {
  name: string;
  description?: string;
  segmentId?: number | null;
  isActive?: boolean;
  changeTolerance?: number | null;
  steps: Omit<ApprovalStep, 'id'>[];
  thresholds?: Omit<ApprovalThreshold, 'id'>[];
}

export async function getApprovalRoutes(): Promise<ApprovalRoute[]> {
  return apiFetch('/approval-routes');
}

export async function getApprovalRoute(id: number): Promise<ApprovalRoute> {
  return apiFetch(`/approval-routes/${id}`);
}

export async function createApprovalRoute(data: ApprovalRouteFormData): Promise<ApprovalRoute> {
  return apiFetch('/approval-routes', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateApprovalRoute(id: number, data: ApprovalRouteFormData): Promise<ApprovalRoute> {
  return apiFetch(`/approval-routes/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

// Lookups
export async function getLookups(table: string): Promise<Array<{ id: number; name: string; isActive?: boolean }>> {
  return apiFetch(`/settings/lookups/${table}`);
}

export async function createLookup(table: string, data: Record<string, unknown>): Promise<{ id: number }> {
  return apiFetch(`/settings/lookups/${table}`, { method: 'POST', body: JSON.stringify(data) });
}

export async function updateLookup(table: string, id: number, data: Record<string, unknown>): Promise<{ id: number }> {
  return apiFetch(`/settings/lookups/${table}/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function deleteLookup(table: string, id: number): Promise<void> {
  await apiFetch(`/settings/lookups/${table}/${id}`, { method: 'DELETE' });
}
