import api from './axiosClient';
import type { RecognitionRule, SystemSetting, IntegrationStatus } from '../types/models';

export const configApi = {
  getRules: () =>
    api.get<RecognitionRule[]>('/config/recognition-rules'),

  updateRule: (eventType: string, data: Partial<RecognitionRule>) =>
    api.put<RecognitionRule>(`/config/recognition-rules/${eventType}`, data),

  getSettings: () =>
    api.get<SystemSetting[]>('/config/settings'),

  updateSettings: (settings: { key: string; value: string }[]) =>
    api.put('/config/settings', settings),

  integrationStatus: () =>
    api.get<IntegrationStatus>('/integrations/status'),
};
