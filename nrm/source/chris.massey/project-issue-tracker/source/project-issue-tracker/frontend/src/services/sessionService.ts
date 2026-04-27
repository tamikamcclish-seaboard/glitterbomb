import { apiClient } from './apiClient';

export const sessionService = {
  getRoles: () => apiClient.get<{ roles: string[] }>('/session/roles'),
  setRole: (role: string) => apiClient.post<{ role: string }>('/session/role', { role }),
  getMe: () =>
    apiClient.get<{ upn: string; displayName: string; activeRole: string }>('/session/me'),
};
