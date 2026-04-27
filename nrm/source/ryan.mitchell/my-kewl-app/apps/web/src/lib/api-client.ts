import {
  PublicClientApplication,
  InteractionRequiredAuthError,
} from '@azure/msal-browser';
import { apiScopes } from '../auth/msal-config';

const API_BASE = '/api/v1';
const DEV_AUTH_BYPASS = import.meta.env.VITE_DEV_AUTH_BYPASS === 'true';

let msalInstance: PublicClientApplication | null = null;

export function setMsalInstance(instance: PublicClientApplication) {
  msalInstance = instance;
}

async function getAccessToken(): Promise<string | null> {
  if (DEV_AUTH_BYPASS) return null;
  if (!msalInstance) throw new Error('MSAL not initialised');
  const accounts = msalInstance.getAllAccounts();
  if (accounts.length === 0) throw new Error('Not authenticated');

  try {
    const response = await msalInstance.acquireTokenSilent({
      scopes: apiScopes,
      account: accounts[0],
    });
    return response.accessToken;
  } catch (error) {
    if (error instanceof InteractionRequiredAuthError) {
      const response = await msalInstance.acquireTokenPopup({
        scopes: apiScopes,
      });
      return response.accessToken;
    }
    throw error;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getAccessToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...headers,
      ...options.headers,
    },
  });

  if (res.status === 204) return undefined as T;

  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.error?.message ?? `Request failed: ${res.status}`);
  }
  return body as T;
}

// ── Tasks ──────────────────────────────────────────────────────────
export const tasksApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<{ data: unknown[]; total: number }>(`/tasks${qs}`);
  },
  get: (id: string) => request<unknown>(`/tasks/${id}`),
  create: (data: unknown) =>
    request<unknown>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: unknown) =>
    request<unknown>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<void>(`/tasks/${id}`, { method: 'DELETE' }),
  toggle: (id: string) =>
    request<unknown>(`/tasks/${id}/toggle`, { method: 'PATCH' }),
  assignTag: (taskId: string, tagId: string) =>
    request<void>(`/tasks/${taskId}/tags/${tagId}`, { method: 'POST' }),
  removeTag: (taskId: string, tagId: string) =>
    request<void>(`/tasks/${taskId}/tags/${tagId}`, { method: 'DELETE' }),
};

// ── Projects ───────────────────────────────────────────────────────
export const projectsApi = {
  list: () => request<unknown[]>('/projects'),
  get: (id: string) => request<unknown>(`/projects/${id}`),
  create: (data: unknown) =>
    request<unknown>('/projects', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: unknown) =>
    request<unknown>(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<void>(`/projects/${id}`, { method: 'DELETE' }),
};

// ── Tags ───────────────────────────────────────────────────────────
export const tagsApi = {
  list: () => request<unknown[]>('/tags'),
  create: (data: unknown) =>
    request<unknown>('/tags', { method: 'POST', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<void>(`/tags/${id}`, { method: 'DELETE' }),
};
