import { apiFetch } from './client';

export interface UserView {
  id: number;
  name: string;
  filters: {
    status?: string;
    category?: string;
    fiscalYear?: string;
    search?: string;
    sortBy?: string;
    sortDir?: string;
  };
  isDefault: boolean;
  createdAt: string;
}

export async function getUserViews(): Promise<UserView[]> {
  return apiFetch('/user-views');
}

export async function createUserView(name: string, filters: Record<string, string>): Promise<UserView> {
  return apiFetch('/user-views', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, filters }),
  });
}

export async function updateUserView(id: number, data: { name?: string; filters?: Record<string, string> }): Promise<UserView> {
  return apiFetch(`/user-views/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export async function deleteUserView(id: number): Promise<void> {
  await apiFetch(`/user-views/${id}`, { method: 'DELETE' });
}

export async function setDefaultView(id: number): Promise<UserView> {
  return apiFetch(`/user-views/${id}/default`, { method: 'PATCH' });
}
