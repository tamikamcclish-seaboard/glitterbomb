import { apiFetch } from './client';
import type { InvestmentSummary } from './investments';

export async function getPendingApprovals(): Promise<InvestmentSummary[]> {
  return apiFetch('/approvals/pending');
}

export async function submitForApproval(investmentId: number): Promise<void> {
  return apiFetch(`/investments/${investmentId}/submit`, { method: 'POST' });
}

export async function approveInvestment(investmentId: number, comment?: string): Promise<void> {
  return apiFetch(`/investments/${investmentId}/approve`, {
    method: 'POST',
    body: JSON.stringify({ comment }),
  });
}

export async function rejectInvestment(investmentId: number, comment: string): Promise<void> {
  return apiFetch(`/investments/${investmentId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ comment }),
  });
}

export async function returnInvestment(investmentId: number, comment: string): Promise<void> {
  return apiFetch(`/investments/${investmentId}/return`, {
    method: 'POST',
    body: JSON.stringify({ comment }),
  });
}

export async function forceApproveInvestment(investmentId: number, comment?: string): Promise<void> {
  return apiFetch(`/investments/${investmentId}/force-approve`, {
    method: 'POST',
    body: JSON.stringify({ comment }),
  });
}

export async function closeInvestment(investmentId: number, comment?: string): Promise<void> {
  return apiFetch(`/investments/${investmentId}/close`, {
    method: 'POST',
    body: JSON.stringify({ comment }),
  });
}

export async function invalidateInvestment(investmentId: number, comment?: string): Promise<void> {
  return apiFetch(`/investments/${investmentId}/invalidate`, {
    method: 'POST',
    body: JSON.stringify({ comment }),
  });
}
