import { apiFetch } from './client';

export interface ReportColumn {
  key: string;
  label: string;
  type: string;
}

export interface SavedReport {
  id: number;
  name: string;
  description: string | null;
  entityType: string;
  columnsJson: string;
  filtersJson: string;
  sortBy: string;
  sortDir: string;
  isShared: boolean;
  isSystem: boolean;
  createdBy: { firstName: string; lastName: string } | null;
  createdAt: string;
}

export interface ReportRunResult {
  data: Record<string, unknown>[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  columns: { key: string; label: string }[];
}

export async function getReports(): Promise<SavedReport[]> {
  return apiFetch('/reports');
}

export async function getReportColumns(): Promise<ReportColumn[]> {
  return apiFetch('/reports/columns');
}

export async function getReport(id: number): Promise<SavedReport> {
  return apiFetch(`/reports/${id}`);
}

export async function createReport(data: {
  name: string;
  description?: string;
  columns: string[];
  filters: Record<string, unknown>;
  sortBy?: string;
  sortDir?: string;
  isShared?: boolean;
}): Promise<SavedReport> {
  return apiFetch('/reports', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateReport(id: number, data: {
  name: string;
  description?: string;
  columns: string[];
  filters: Record<string, unknown>;
  sortBy?: string;
  sortDir?: string;
  isShared?: boolean;
}): Promise<SavedReport> {
  return apiFetch(`/reports/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteReport(id: number): Promise<void> {
  await apiFetch(`/reports/${id}`, { method: 'DELETE' });
}

export async function runReport(id: number, page = 1, pageSize = 50): Promise<ReportRunResult> {
  return apiFetch(`/reports/${id}/run?page=${page}&pageSize=${pageSize}`);
}

export function getReportExportUrl(id: number, format = 'csv'): string {
  return `/api/reports/${id}/export?format=${format}`;
}
