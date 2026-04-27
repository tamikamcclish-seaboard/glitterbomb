import api from './axiosClient';
import type { PagedResult, CardQueueItem } from '../types/models';

export const cardApi = {
  queue: (params?: Record<string, string | number>) =>
    api.get<PagedResult<CardQueueItem>>('/cards/queue', { params }),

  getPdf: (id: number) =>
    api.get(`/cards/${id}/pdf`, { responseType: 'blob' }),

  updateStatus: (id: number, status: string) =>
    api.patch(`/cards/${id}/status`, { status }),

  batchPrint: () =>
    api.post<{ generatedCount: number }>('/cards/batch-print'),
};
