import apiClient from './apiClient';
import type { ReportMetrics } from '../types/report';

export async function getReportMetrics(): Promise<ReportMetrics> {
  const res = await apiClient.get<ReportMetrics>('/api/reports/metrics');
  return res.data;
}
