import api from './axiosClient';
import type { PagedResult, Employee, EmployeeDetail, SyncStatus, SyncResult } from '../types/models';

export const employeeApi = {
  list: (params?: Record<string, string | number | boolean>) =>
    api.get<PagedResult<Employee>>('/employees', { params }),

  get: (id: number) =>
    api.get<EmployeeDetail>(`/employees/${id}`),

  syncStatus: () =>
    api.get<SyncStatus>('/employees/sync/status'),

  triggerSync: () =>
    api.post<SyncResult>('/employees/sync'),
};
