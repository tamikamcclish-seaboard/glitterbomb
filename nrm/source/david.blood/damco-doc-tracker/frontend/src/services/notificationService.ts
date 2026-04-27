import apiClient from './apiClient';
import type { AgingNotification } from '../types/report';

export async function getAgingNotifications(): Promise<AgingNotification> {
  const res = await apiClient.get<AgingNotification>('/api/notifications/aging');
  return res.data;
}
