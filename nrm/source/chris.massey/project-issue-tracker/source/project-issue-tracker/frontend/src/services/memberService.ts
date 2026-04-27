import { apiClient } from './apiClient';
import type { ProjectMemberSummary } from './projectService';

export interface AddMemberRequest {
  userUpn: string;
  displayName: string;
  role: string;
  projectRoleIds: number[];
}

export interface UpdateMemberRequest {
  role: string;
  projectRoleIds: number[];
}

export const memberService = {
  getMembers: (projectId: number): Promise<ProjectMemberSummary[]> =>
    apiClient.get<ProjectMemberSummary[]>(`/projects/${projectId}/members`).then(r => r.data),

  addMember: (projectId: number, data: AddMemberRequest): Promise<ProjectMemberSummary> =>
    apiClient.post<ProjectMemberSummary>(`/projects/${projectId}/members`, data).then(r => r.data),

  updateMember: (projectId: number, memberId: number, data: UpdateMemberRequest): Promise<ProjectMemberSummary> =>
    apiClient.put<ProjectMemberSummary>(`/projects/${projectId}/members/${memberId}`, data).then(r => r.data),

  removeMember: (projectId: number, memberId: number): Promise<void> =>
    apiClient.delete(`/projects/${projectId}/members/${memberId}`).then(() => {}),
};
