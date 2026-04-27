import { apiFetch } from './client';

export interface ForecastMonthly {
  month: number;
  monthName: string;
  forecast: number;
  budget: number;
  actual: number;
  cumForecast: number;
  cumActual: number;
}

export interface ForecastSegmentSummary {
  segmentId: number;
  segmentName: string;
  budgeted: number;
  forecast: number;
  approved: number;
  actual: number;
  count: number;
}

export interface ForecastSummary {
  monthly: ForecastMonthly[];
  segments: ForecastSegmentSummary[];
  totals: { budgeted: number; forecast: number; approved: number; actual: number; count: number };
}

export interface ForecastListItem {
  id: number;
  name: string;
  fiscalYear: number;
  version: number;
  isActive: boolean;
  lockedThroughMonth: number;
  segment: { id: number; name: string; code: string };
  createdBy?: { id: number; firstName: string; lastName: string; email: string } | null;
  _count?: { entries: number };
}

export interface ForecastDetail {
  id: number;
  name: string;
  segmentId: number;
  fiscalYear: number;
  version: number;
  isActive: boolean;
  lockedThroughMonth: number;
  segment: { id: number; name: string; code: string };
  createdBy?: { id: number; firstName: string; lastName: string; email: string } | null;
  entries: Array<{
    id: number;
    investmentId: number | null;
    month: number;
    year: number;
    forecastAmount: number | null;
    actualAmount: number | null;
    notes: string | null;
    investment?: { id: number; arNumber: string; title: string } | null;
  }>;
}

export interface ForecastFormData {
  name: string;
  segmentId: number;
  fiscalYear: number;
  entries?: Array<{
    investmentId?: number;
    month: number;
    year: number;
    forecastAmount: number;
    actualAmount?: number;
    notes?: string;
  }>;
}

export interface ForecastEntryUpdate {
  id?: number;
  investmentId?: number;
  month: number;
  year: number;
  forecastAmount: number;
  actualAmount?: number;
  notes?: string;
}

export async function getForecastSummary(fiscalYear: number, segmentId?: number): Promise<ForecastSummary> {
  const params = new URLSearchParams({ fiscalYear: String(fiscalYear) });
  if (segmentId) params.set('segmentId', String(segmentId));
  return apiFetch(`/forecasts/summary?${params}`);
}

export async function getForecasts(fiscalYear?: number, segmentId?: number, isActive?: boolean): Promise<ForecastListItem[]> {
  const params = new URLSearchParams();
  if (fiscalYear) params.set('fiscalYear', String(fiscalYear));
  if (segmentId) params.set('segmentId', String(segmentId));
  if (isActive !== undefined) params.set('isActive', String(isActive));
  const qs = params.toString();
  return apiFetch(`/forecasts${qs ? `?${qs}` : ''}`);
}

export async function getForecast(id: number): Promise<ForecastDetail> {
  return apiFetch(`/forecasts/${id}`);
}

export async function createForecast(data: ForecastFormData): Promise<ForecastDetail> {
  return apiFetch('/forecasts', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateForecast(id: number, data: Partial<ForecastFormData>): Promise<ForecastListItem> {
  return apiFetch(`/forecasts/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function updateForecastEntries(id: number, entries: ForecastEntryUpdate[]): Promise<ForecastDetail> {
  return apiFetch(`/forecasts/${id}/entries`, { method: 'PUT', body: JSON.stringify({ entries }) });
}
