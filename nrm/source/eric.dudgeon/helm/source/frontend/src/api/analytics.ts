import { apiFetch } from './client';

// ─── Types ───

export interface KpiSummary {
  totalCapex: number;
  activeArs: number;
  pendingAmount: number;
  pendingCount: number;
  budgetUtilization: number;
  totalBudgeted: number;
  totalSpent: number;
}

export interface CapexBySegment {
  segment: string;
  segmentCode: string;
  color: string;
  total: number;
}

export interface PipelineStatus {
  status: string;
  label: string;
  count: number;
  color: string;
}

export interface BudgetUtilization {
  segment: string;
  color: string;
  budgeted: number;
  spent: number;
  approved: number;
  utilization: number;
  count: number;
}

export interface RecentApproval {
  id: number;
  investmentId: number;
  arNumber: string;
  title: string;
  action: string;
  actorName: string;
  stepOrder: number;
  date: string;
}

// ─── API Functions ───

export function fetchKpis(fiscalYear: number): Promise<KpiSummary> {
  return apiFetch<KpiSummary>(`/analytics/kpis?fiscalYear=${fiscalYear}`);
}

export function fetchCapexBySegment(fiscalYear: number): Promise<CapexBySegment[]> {
  return apiFetch<CapexBySegment[]>(`/analytics/capex-by-segment?fiscalYear=${fiscalYear}`);
}

export function fetchPipelineStatus(fiscalYear: number): Promise<PipelineStatus[]> {
  return apiFetch<PipelineStatus[]>(`/analytics/pipeline-status?fiscalYear=${fiscalYear}`);
}

export function fetchBudgetUtilization(fiscalYear: number): Promise<BudgetUtilization[]> {
  return apiFetch<BudgetUtilization[]>(`/analytics/budget-utilization?fiscalYear=${fiscalYear}`);
}

export function fetchRecentApprovals(limit = 10): Promise<RecentApproval[]> {
  return apiFetch<RecentApproval[]>(`/analytics/recent-approvals?limit=${limit}`);
}
