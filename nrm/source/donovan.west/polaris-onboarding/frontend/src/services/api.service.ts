/**
 * @module api-service
 * HTTP client for interacting with the Polaris Onboarding API.
 */

import type {
  SecurityGroup,
  OnboardingRequest,
  CreateOnboardingRequest,
  Approver,
} from '@polaris-onboarding/shared';
import { getCachedSwaUser } from '../auth/swaAuth';

const API_BASE = '/api/v1';

async function handleResponse<T>(response: Response): Promise<T> {
  if (response.status === 401) {
    throw new Error('API returned 401 — not authenticated');
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: response.statusText,
    }));
    throw new Error(error.message || `Request failed: ${response.status}`);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json();
}

/** Fetch wrapper — passes SWA principal as fallback header for linked backends. */
function authFetch(url: string, init?: RequestInit): Promise<Response> {
  const swaUser = getCachedSwaUser();
  const headers = new Headers(init?.headers);
  if (swaUser) {
    headers.set('x-swa-principal-fallback', btoa(JSON.stringify(swaUser)));
  }
  return fetch(url, { ...init, headers });
}

// --- Onboarding Requests ---

export async function submitOnboardingRequest(
  data: CreateOnboardingRequest
): Promise<OnboardingRequest> {
  const res = await authFetch(`${API_BASE}/onboarding-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<OnboardingRequest>(res);
}

export async function getOnboardingRequests(): Promise<OnboardingRequest[]> {
  const res = await authFetch(`${API_BASE}/onboarding-requests`);
  return handleResponse<OnboardingRequest[]>(res);
}

// --- Security Groups ---

export async function getSecurityGroups(): Promise<SecurityGroup[]> {
  const res = await authFetch(`${API_BASE}/security-groups`);
  return handleResponse<SecurityGroup[]>(res);
}

export async function createSecurityGroup(
  name: string
): Promise<SecurityGroup> {
  const res = await authFetch(`${API_BASE}/security-groups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  return handleResponse<SecurityGroup>(res);
}

export async function updateSecurityGroup(
  id: number,
  name: string
): Promise<SecurityGroup> {
  const res = await authFetch(`${API_BASE}/security-groups/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  return handleResponse<SecurityGroup>(res);
}

export async function deleteSecurityGroup(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/security-groups/${id}`, {
    method: 'DELETE',
  });
  return handleResponse<void>(res);
}

export async function addApprover(
  securityGroupId: number,
  email: string
): Promise<Approver> {
  const res = await authFetch(
    `${API_BASE}/security-groups/${securityGroupId}/approvers`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }
  );
  return handleResponse<Approver>(res);
}

export async function removeApprover(
  securityGroupId: number,
  approverId: number
): Promise<void> {
  const res = await authFetch(
    `${API_BASE}/security-groups/${securityGroupId}/approvers/${approverId}`,
    { method: 'DELETE' }
  );
  return handleResponse<void>(res);
}

// --- Allowed Users ---

export interface AllowedUserRecord {
  id: number;
  email: string;
  name: string;
  created_at: string;
}

export async function getAllowedUsers(): Promise<AllowedUserRecord[]> {
  const res = await authFetch(`${API_BASE}/allowed-users`);
  return handleResponse<AllowedUserRecord[]>(res);
}

export async function addAllowedUser(
  email: string,
  name: string
): Promise<AllowedUserRecord> {
  const res = await authFetch(`${API_BASE}/allowed-users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, name }),
  });
  return handleResponse<AllowedUserRecord>(res);
}

export async function removeAllowedUser(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/allowed-users/${id}`, {
    method: 'DELETE',
  });
  return handleResponse<void>(res);
}

// --- Locations ---

export interface LocationRecord {
  id: number;
  name: string;
  created_at: string;
}

export async function getLocations(): Promise<LocationRecord[]> {
  const res = await authFetch(`${API_BASE}/locations`);
  return handleResponse<LocationRecord[]>(res);
}

export async function addLocation(name: string): Promise<LocationRecord> {
  const res = await authFetch(`${API_BASE}/locations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  return handleResponse<LocationRecord>(res);
}

export async function removeLocation(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/locations/${id}`, {
    method: 'DELETE',
  });
  return handleResponse<void>(res);
}

// --- Approval (public, no auth required) ---

export async function getApprovalRequest(token: string): Promise<OnboardingRequest> {
  const res = await fetch(`${API_BASE}/onboarding-requests/approve/${token}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { message?: string }).message || 'Failed to fetch approval request');
  }
  return res.json();
}

export async function submitApproval(token: string, approverEmail: string): Promise<OnboardingRequest> {
  const res = await fetch(`${API_BASE}/onboarding-requests/approve/${token}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approverEmail }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const error = new Error((err as { message?: string }).message || 'Approval failed') as Error & { status: number };
    error.status = res.status;
    throw error;
  }
  return res.json();
}

// --- Pending Approvals (authenticated) ---

export async function getPendingApprovals(): Promise<OnboardingRequest[]> {
  const res = await authFetch(`${API_BASE}/onboarding-requests/pending`);
  return handleResponse<OnboardingRequest[]>(res);
}

export async function approveRequest(token: string): Promise<OnboardingRequest> {
  const res = await authFetch(`${API_BASE}/onboarding-requests/approve-auth/${token}`, {
    method: 'POST',
  });
  return handleResponse<OnboardingRequest>(res);
}

export async function denyRequest(token: string): Promise<OnboardingRequest> {
  const res = await authFetch(`${API_BASE}/onboarding-requests/deny/${token}`, {
    method: 'POST',
  });
  return handleResponse<OnboardingRequest>(res);
}
