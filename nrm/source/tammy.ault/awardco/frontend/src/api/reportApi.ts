import api from './axiosClient';
import type { OperationalReport, FinancialReport, Metrics } from '../types/models';

interface ComplianceReport {
  records: Array<{
    rewardId: number;
    employeeName: string;
    adpEmployeeId: string;
    fileNumber: string;
    dateGiftReceived: string | null;
    monetaryAmount: number;
    giftType: string | null;
    giftDetails: string | null;
    costCenter: string;
    payGroup: string;
    status: string;
    exportedToPayroll: boolean;
  }>;
  totalCount: number;
}

export const reportApi = {
  operational: (params?: Record<string, string>) =>
    api.get<OperationalReport>('/reports/operational', { params }),

  financial: (params?: Record<string, string>) =>
    api.get<FinancialReport>('/reports/financial', { params }),

  compliance: (params?: Record<string, string>) =>
    api.get<ComplianceReport>('/reports/compliance', { params }),

  metrics: () =>
    api.get<Metrics>('/reports/metrics'),

  exportReport: (type: string, format: string, params?: Record<string, string>) =>
    api.get('/reports/export', { params: { type, format, ...params }, responseType: 'blob' }),
};
