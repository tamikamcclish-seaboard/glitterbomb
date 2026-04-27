import { apiClient } from './apiClient';

export async function assignKeyToGroup(keyId: string, groupId: string | null) {
  await apiClient.patch(`/api/keys/${encodeURIComponent(keyId)}/group`, { groupId });
}
