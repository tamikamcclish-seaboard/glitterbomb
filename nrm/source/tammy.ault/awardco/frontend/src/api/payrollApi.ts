import api from './axiosClient';
import type { PagedResult, PayrollExportItem, PayrollExportDetail } from '../types/models';

export const payrollApi = {
  triggerExport: (targetSystem: string) =>
    api.post<PayrollExportItem>('/payroll/export', { targetSystem }),

  list: (params?: Record<string, number>) =>
    api.get<PagedResult<PayrollExportItem>>('/payroll/exports', { params }),

  get: (id: number) =>
    api.get<PayrollExportDetail>(`/payroll/exports/${id}`),

  download: (id: number, format: string = 'csv') =>
    api.get(`/payroll/exports/${id}/download`, { params: { format }, responseType: 'blob' }),
};
