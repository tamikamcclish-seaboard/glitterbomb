import api from './axiosClient';
import type { PagedResult, RecognitionEvent, RecognitionEventDetail, RecognitionRunResult } from '../types/models';

export const recognitionApi = {
  list: (params?: Record<string, string | number>) =>
    api.get<PagedResult<RecognitionEvent>>('/recognition-events', { params }),

  upcoming: () =>
    api.get<RecognitionEvent[]>('/recognition-events/upcoming'),

  get: (id: number) =>
    api.get<RecognitionEventDetail>(`/recognition-events/${id}`),

  manualTrigger: (date: string) =>
    api.post<RecognitionRunResult>('/recognition-events/manual', { date }),
};
