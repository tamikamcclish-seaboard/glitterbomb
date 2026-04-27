import { apiClient } from './apiClient';

export interface ProjectSummary {
  id: number;
  projectCode: string;
  name: string;
  description?: string;
  status: string;
  startDate?: string;
  targetEndDate?: string;
  projectManagerUpn?: string;
  createdByUpn: string;
  createdDate: string;
  openIssueCount: number;
  teamNames: string[];
}

export interface MilestoneSummary {
  id: number;
  name: string;
  status: string;
  startDate?: string;
  targetEndDate?: string;
}

export interface ProjectMemberSummary {
  id: number;
  userUpn: string;
  displayName: string;
  role: string;
  projectRoles?: string[];
  isActive: boolean;
}

export interface ProjectDetail {
  id: number;
  projectCode: string;
  name: string;
  description?: string;
  status: string;
  startDate?: string;
  targetEndDate?: string;
  projectManagerUpn?: string;
  createdByUpn: string;
  createdDate: string;
  milestones: MilestoneSummary[];
  members: ProjectMemberSummary[];
}

export interface CreateProjectRequest {
  projectCode: string;
  name: string;
  description?: string;
  status: string;
  startDate?: string;
  targetEndDate?: string;
  projectManagerUpn?: string;
}

export interface UpdateProjectRequest {
  name: string;
  description?: string;
  status: string;
  startDate?: string;
  targetEndDate?: string;
  projectManagerUpn?: string;
}

export const projectService = {
  getProjects: (): Promise<ProjectSummary[]> =>
    apiClient.get<ProjectSummary[]>('/projects').then(r => r.data),

  getProjectByCode: (code: string): Promise<ProjectDetail> =>
    apiClient.get<ProjectDetail>(`/projects/code/${code}`).then(r => r.data),

  createProject: (data: CreateProjectRequest): Promise<ProjectDetail> =>
    apiClient.post<ProjectDetail>('/projects', data).then(r => r.data),

  updateProject: (id: number, data: UpdateProjectRequest): Promise<ProjectDetail> =>
    apiClient.put<ProjectDetail>(`/projects/${id}`, data).then(r => r.data),

  patchProjectStatus: (id: number, status: string): Promise<ProjectDetail> =>
    apiClient.patch<ProjectDetail>(`/projects/${id}/status`, { status }).then(r => r.data),
};
