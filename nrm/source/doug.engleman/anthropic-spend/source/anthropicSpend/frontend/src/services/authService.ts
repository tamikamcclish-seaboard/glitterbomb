import { apiClient } from './apiClient';

export async function validateKey(key: string, rememberOnDevice: boolean) {
  const { data } = await apiClient.post('/api/auth/validate', { key, rememberOnDevice });
  return data as { masked: string; valid: boolean; source: string };
}
export async function loadFromKeyring() {
  const { data } = await apiClient.get('/api/auth/load-from-keyring');
  return data as { masked: string; valid: boolean; source: string };
}
export async function saveToKeyring() {
  await apiClient.post('/api/auth/save-to-keyring');
}
export async function clearFromKeyring() {
  await apiClient.delete('/api/auth/clear-from-keyring');
}
