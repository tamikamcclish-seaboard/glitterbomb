import { apiClient } from './apiClient';

export interface ProjectRoleDto {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface CreateProjectRoleRequest {
  name: string;
  description?: string;
}

export interface UpdateProjectRoleRequest {
  name: string;
  description?: string;
}

export const projectRoleService = {
  getProjectRoles: (activeOnly = false): Promise<ProjectRoleDto[]> =>
    apiClient.get('/project-roles', { params: { activeOnly } }).then(r => r.data),

  getProjectRole: (id: number): Promise<ProjectRoleDto> =>
    apiClient.get('/project-roles/' + id).then(r => r.data),

  createProjectRole: (req: CreateProjectRoleRequest): Promise<ProjectRoleDto> =>
    apiClient.post('/project-roles', req).then(r => r.data),

  updateProjectRole: (id: number, req: UpdateProjectRoleRequest): Promise<ProjectRoleDto> =>
    apiClient.put('/project-roles/' + id, req).then(r => r.data),

  setActive: (id: number, isActive: boolean): Promise<ProjectRoleDto> =>
    apiClient.patch('/project-roles/' + id + '/status', { isActive }).then(r => r.data),
  deleteProjectRole: (id: number): Promise<void> =>
    apiClient.delete('/project-roles/' + id).then(() => undefined),
};