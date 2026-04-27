import { apiClient } from './apiClient';

export interface MilestoneDetail {
  id: number;
  projectId: number;
  name: string;
  description?: string;
  status: string; // 'OnTrack' | 'AtRisk' | 'Blocked' | 'Completed'
  startDate?: string;
  targetDate?: string;
  predecessorMilestoneId?: number;
  predecessorMilestoneName?: string;
  openLinkedIssueCount: number;
}

export interface CreateMilestoneRequest {
  name: string;
  description?: string;
  startDate?: string;
  targetDate?: string;
  predecessorMilestoneId?: number;
}

export interface UpdateMilestoneRequest {
  name: string;
  description?: string;
  startDate?: string;
  targetDate?: string;
  predecessorMilestoneId?: number;
}

export const milestoneService = {
  getByProject: (projectId: number): Promise<MilestoneDetail[]> =>
    apiClient.get<MilestoneDetail[]>(`/projects/${projectId}/milestones`).then(r => r.data),

  getById: (projectId: number, id: number): Promise<MilestoneDetail> =>
    apiClient.get<MilestoneDetail>(`/projects/${projectId}/milestones/${id}`).then(r => r.data),

  create: (projectId: number, data: CreateMilestoneRequest): Promise<MilestoneDetail> =>
    apiClient.post<MilestoneDetail>(`/projects/${projectId}/milestones`, data).then(r => r.data),

  update: (projectId: number, id: number, data: UpdateMilestoneRequest): Promise<MilestoneDetail> =>
    apiClient.put<MilestoneDetail>(`/projects/${projectId}/milestones/${id}`, data).then(r => r.data),

  delete: (projectId: number, id: number): Promise<void> =>
    apiClient.delete(`/projects/${projectId}/milestones/${id}`).then(() => undefined),
};
