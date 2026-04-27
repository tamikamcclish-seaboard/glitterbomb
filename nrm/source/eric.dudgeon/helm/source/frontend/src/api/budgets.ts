import { apiFetch } from './client';

export interface BudgetSummary {
  id: number;
  name: string;
  fiscalYear: number;
  totalAmount: number;
  allocatedAmount: number;
  spentAmount: number;
  status: string;
  segment: { id: number; name: string; code: string };
  _count?: { investments: number };
}

export interface BudgetSegmentSummary {
  segmentId: number;
  segmentName: string;
  budgeted: number;
  approved: number;
  actual: number;
  forecast: number;
  count: number;
}

export interface BudgetCategorySummary {
  category: string;
  budgeted: number;
  approved: number;
  actual: number;
  count: number;
}

export interface BudgetOverview {
  segments: BudgetSegmentSummary[];
  categories: BudgetCategorySummary[];
  totals: { budgeted: number; approved: number; actual: number; forecast: number; count: number };
}

export async function getBudgets(fiscalYear?: number): Promise<BudgetSummary[]> {
  const params = fiscalYear ? `?fiscalYear=${fiscalYear}` : '';
  return apiFetch(`/budgets${params}`);
}

export async function getBudgetSummary(fiscalYear: number, segmentId?: number): Promise<BudgetOverview> {
  const params = new URLSearchParams({ fiscalYear: String(fiscalYear) });
  if (segmentId) params.set('segmentId', String(segmentId));
  return apiFetch(`/budgets/summary?${params}`);
}

export async function getBudget(id: number): Promise<any> {
  return apiFetch(`/budgets/${id}`);
}

export interface BudgetFormData {
  name: string;
  segmentId: number;
  fiscalYear: number;
  totalAmount: number;
  notes?: string;
  lineItems?: Array<{ category: string; description?: string; amount: number }>;
}

export async function createBudget(data: BudgetFormData): Promise<any> {
  return apiFetch('/budgets', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateBudget(id: number, data: Partial<BudgetFormData>): Promise<any> {
  return apiFetch(`/budgets/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function deleteBudget(id: number): Promise<void> {
  await apiFetch(`/budgets/${id}`, { method: 'DELETE' });
}
