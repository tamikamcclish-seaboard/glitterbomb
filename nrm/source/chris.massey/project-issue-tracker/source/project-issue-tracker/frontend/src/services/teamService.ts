import { apiClient } from './apiClient';

export interface TeamDto {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface CreateTeamRequest {
  name: string;
  description?: string;
}

export interface UpdateTeamRequest {
  name: string;
  description?: string;
}

export const teamService = {
  getTeams: (activeOnly = false): Promise<TeamDto[]> =>
    apiClient.get('/teams', { params: { activeOnly } }).then(r => r.data),

  getTeam: (id: number): Promise<TeamDto> =>
    apiClient.get('/teams/' + id).then(r => r.data),

  createTeam: (req: CreateTeamRequest): Promise<TeamDto> =>
    apiClient.post('/teams', req).then(r => r.data),

  updateTeam: (id: number, req: UpdateTeamRequest): Promise<TeamDto> =>
    apiClient.put('/teams/' + id, req).then(r => r.data),

  setActive: (id: number, isActive: boolean): Promise<TeamDto> =>
    apiClient.patch('/teams/' + id + '/status', { isActive }).then(r => r.data),
  deleteTeam: (id: number): Promise<void> =>
    apiClient.delete('/teams/' + id).then(() => undefined),
};