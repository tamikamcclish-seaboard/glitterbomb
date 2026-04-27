import api from './axiosClient';
import type { PagedResult, RewardClaim, RewardTransaction, RewardSchedule } from '../types/models';

export const rewardApi = {
  getClaim: (token: string) =>
    api.get<RewardClaim>(`/rewards/claim/${token}`),

  submitClaim: (token: string, selection: { giftType: string; giftDetails?: string }) =>
    api.post<RewardClaim>(`/rewards/claim/${token}`, selection),

  list: (params?: Record<string, string | number>) =>
    api.get<PagedResult<RewardTransaction>>('/rewards', { params }),

  get: (id: number) =>
    api.get<RewardTransaction>(`/rewards/${id}`),

  getSchedule: () =>
    api.get<RewardSchedule[]>('/rewards/schedule'),

  updateSchedule: (schedules: { milestoneYear: number; rewardAmount: number; isActive: boolean }[]) =>
    api.put('/rewards/schedule', schedules),
};
