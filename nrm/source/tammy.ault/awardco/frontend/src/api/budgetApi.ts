import api from './axiosClient';
import type { Budget, BudgetDetail, BudgetSummary } from '../types/models';

export const budgetApi = {
  list: () =>
    api.get<Budget[]>('/budgets'),

  get: (costCenter: string) =>
    api.get<BudgetDetail>(`/budgets/${encodeURIComponent(costCenter)}`),

  update: (costCenter: string, annualBudget: number) =>
    api.put(`/budgets/${encodeURIComponent(costCenter)}`, { annualBudget }),

  summary: () =>
    api.get<BudgetSummary>('/budgets/summary'),
};
