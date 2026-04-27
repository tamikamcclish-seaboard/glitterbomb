import { apiClient } from './apiClient';

export async function getSpend(start: string, end: string, tz: string) {
  const { data } = await apiClient.get('/api/spend', { params: { start, end, tz } });
  return data as Array<{ date: string; totalSpendUsd: number; byKey: Record<string, number> }>;
}
export async function getKeys(start: string, end: string, tz: string) {
  const { data } = await apiClient.get('/api/spend/keys', { params: { start, end, tz } });
  return data as Array<{ id: string; displayName: string | null; groupId: string | null; groupName: string | null; spendUsd: number }>;
}
export async function refreshSpend(start: string, end: string, tz: string) {
  const { data } = await apiClient.post('/api/spend/refresh', {}, { params: { start, end, tz } });
  return data as { buckets: Array<{ date: string; totalSpendUsd: number; byKey: Record<string, number> }>; refreshedAt: string };
}
