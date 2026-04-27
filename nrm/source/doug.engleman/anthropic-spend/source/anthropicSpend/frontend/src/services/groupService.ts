import { apiClient } from './apiClient';

export async function getGroups() {
  const { data } = await apiClient.get('/api/groups');
  return data as Array<{ id: string; name: string; createdAt: string }>;
}
export async function createGroup(name: string) {
  const { data } = await apiClient.post('/api/groups', { name });
  return data as { id: string; name: string; createdAt: string };
}
export async function renameGroup(id: string, name: string) {
  const { data } = await apiClient.patch(`/api/groups/${id}`, { name });
  return data as { id: string; name: string; createdAt: string };
}
export async function deleteGroup(id: string) {
  await apiClient.delete(`/api/groups/${id}`);
}
