import { useState, useEffect, useCallback } from 'react';
import apiClient from '../apiClient';
import type { ReportFilters, ExportFormat, SortDirection } from '../../types';

// ── Report row types matching backend DTOs ──

export interface ByResourceRow {
  resourceName: string;
  resourceType: string;
  role: string;
  managerName: string | null;
  weekStartDate: string;
  projectName: string | null;
  taskName: string;
  category: string;
  totalHours: number;
  status: string;
  isOverThreshold: boolean;
  allocatedHours: number | null;
  actualHours: number;
  remainingHours: number | null;
}

export interface ByProjectRow {
  projectName: string | null;
  resourceName: string;
  taskName: string;
  weekStartDate: string;
  totalHours: number;
  resourceType: string;
  allocatedHours: number | null;
  actualHours: number;
  remainingHours: number | null;
}

export interface UtilizationRow {
  resourceName: string;
  resourceType: string;
  role: string;
  totalHoursLogged: number;
  standardHours: number;
  utilizationPercent: number;
  weeksWithEntries: number;
  weeksInPeriod: number;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type ReportType = 'by-resource' | 'by-project' | 'utilization';

// ── useReport ──

interface UseReportParams {
  reportType: ReportType;
  filters: ReportFilters;
  sortBy: string;
  sortDirection: SortDirection;
  page: number;
  pageSize: number;
}

interface UseReportResult<T> {
  data: PagedResult<T> | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useReport<T = Record<string, unknown>>(
  params: UseReportParams,
): UseReportResult<T> {
  const [data, setData] = useState<PagedResult<T> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { reportType, filters, sortBy, sortDirection, page, pageSize } = params;

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const queryParams: Record<string, string | number> = {
        sortBy,
        sortDirection,
        page,
        pageSize,
      };

      if (filters.startDate) queryParams.startDate = filters.startDate;
      if (filters.endDate) queryParams.endDate = filters.endDate;
      if (filters.resourceId) queryParams.resourceId = filters.resourceId;
      if (filters.projectId) queryParams.projectId = filters.projectId;
      if (filters.taskId) queryParams.taskId = filters.taskId;
      if (filters.weekNumber) queryParams.weekNumber = filters.weekNumber;
      if (filters.resourceType) queryParams.resourceType = filters.resourceType;
      if (filters.role) queryParams.role = filters.role;
      if (filters.managerId) queryParams.managerId = filters.managerId;

      const response = await apiClient.get<PagedResult<T>>(
        `/api/reports/${reportType}`,
        { params: queryParams },
      );
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load report';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [reportType, filters, sortBy, sortDirection, page, pageSize]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  return { data, isLoading, error, refetch: fetchReport };
}

// ── useExportReport ──

interface UseExportReportResult {
  exportReport: (format: ExportFormat, reportType: ReportType, filters: ReportFilters) => Promise<void>;
  isExporting: boolean;
  error: string | null;
}

export function useExportReport(): UseExportReportResult {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportReport = useCallback(
    async (format: ExportFormat, reportType: ReportType, filters: ReportFilters) => {
      setIsExporting(true);
      setError(null);
      try {
        const queryParams: Record<string, string | number> = {
          format,
          reportType,
        };

        if (filters.startDate) queryParams.startDate = filters.startDate;
        if (filters.endDate) queryParams.endDate = filters.endDate;
        if (filters.resourceId) queryParams.resourceId = filters.resourceId;
        if (filters.projectId) queryParams.projectId = filters.projectId;
        if (filters.taskId) queryParams.taskId = filters.taskId;
        if (filters.weekNumber) queryParams.weekNumber = filters.weekNumber;
        if (filters.resourceType) queryParams.resourceType = filters.resourceType;
        if (filters.role) queryParams.role = filters.role;
        if (filters.managerId) queryParams.managerId = filters.managerId;

        const response = await apiClient.get('/api/reports/export', {
          params: queryParams,
          responseType: 'blob',
        });

        // Extract filename from Content-Disposition header or generate one
        const contentDisposition = response.headers['content-disposition'] as string | undefined;
        let fileName = `starlog-report-${reportType}.${format === 'xlsx' ? 'xlsx' : format}`;
        if (contentDisposition) {
          const match = /filename[^;=\n]*=["']?([^"';\n]*)/.exec(contentDisposition);
          if (match?.[1]) {
            fileName = match[1];
          }
        }

        // Trigger browser download
        const blob = new Blob([response.data as BlobPart]);
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to export report';
        setError(message);
      } finally {
        setIsExporting(false);
      }
    },
    [],
  );

  return { exportReport, isExporting, error };
}
