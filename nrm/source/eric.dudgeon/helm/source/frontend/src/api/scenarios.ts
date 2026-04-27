import { apiFetch } from './client';

export interface ScenarioSummary {
  id: number;
  name: string;
  description: string | null;
  fiscalYear: number;
  createdBy: { firstName: string; lastName: string };
  itemCount: number;
  totalIncluded: number;
  createdAt: string;
}

export interface ScenarioDetail {
  id: number;
  name: string;
  description: string | null;
  fiscalYear: number;
  createdBy: { firstName: string; lastName: string };
  items: ScenarioItemDetail[];
  segmentBreakdown: SegmentBreakdown[];
  totalIncluded: number;
  totalExcluded: number;
  itemCount: number;
}

export interface ScenarioItemDetail {
  id: number;
  action: string;
  modifiedAmount: number | null;
  notes: string | null;
  investment: {
    id: number;
    arNumber: string;
    title: string;
    category: string;
    status: string;
    requestedAmount: number;
    budgetedAmount: number | null;
    segment: { name: string } | null;
  };
}

export interface SegmentBreakdown {
  segment: string;
  included: number;
  excluded: number;
  countIn: number;
  countEx: number;
}

export interface ScenarioComparison {
  scenarioA: { id: number; name: string; total: number };
  scenarioB: { id: number; name: string; total: number };
  segments: { segment: string; a: number; b: number; diff: number }[];
}

export async function getScenarios(): Promise<ScenarioSummary[]> {
  return apiFetch('/scenarios');
}

export async function getScenario(id: number): Promise<ScenarioDetail> {
  return apiFetch(`/scenarios/${id}`);
}

export async function createScenario(data: {
  name: string;
  description?: string;
  fiscalYear: number;
  excludeIds?: number[];
}): Promise<ScenarioDetail> {
  return apiFetch('/scenarios', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateScenario(
  id: number,
  data: { name?: string; description?: string },
): Promise<ScenarioDetail> {
  return apiFetch(`/scenarios/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function toggleScenarioItem(
  scenarioId: number,
  itemId: number,
): Promise<ScenarioItemDetail> {
  return apiFetch(`/scenarios/${scenarioId}/items/${itemId}/toggle`, {
    method: 'POST',
  });
}

export async function updateScenarioItem(
  scenarioId: number,
  itemId: number,
  data: { action?: string; modifiedAmount?: number | null; notes?: string },
): Promise<ScenarioItemDetail> {
  return apiFetch(`/scenarios/${scenarioId}/items/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function compareScenarios(
  idA: number,
  idB: number,
): Promise<ScenarioComparison> {
  return apiFetch(`/scenarios/compare?a=${idA}&b=${idB}`);
}

export async function deleteScenario(id: number): Promise<void> {
  await apiFetch(`/scenarios/${id}`, { method: 'DELETE' });
}
