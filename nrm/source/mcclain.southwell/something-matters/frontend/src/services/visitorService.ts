import apiClient from './apiClient';

export interface VisitorCreateRequest {
  firstName: string;
  lastName: string;
  company: string;
  purposeId: number;
  hostContactId: number;
}

export interface VisitorResponse {
  id: number;
  firstName: string;
  lastName: string;
  company: string;
  purposeName: string;
  hostContactName: string;
  hostContactEmail: string;
  signInDate: string;
  signInTime: string;
  notificationStatus: string;
}

export interface PagedVisitors {
  items: VisitorResponse[];
  total: number;
  page: number;
  pageSize: number;
}

export async function createVisitor(data: VisitorCreateRequest) {
  const res = await apiClient.post('/api/visitors', data);
  return res.data;
}

export async function getTodayVisitors(): Promise<VisitorResponse[]> {
  const res = await apiClient.get('/api/visitors/today');
  return res.data;
}

export async function searchVisitors(params: {
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PagedVisitors> {
  const res = await apiClient.get('/api/visitors', { params });
  return res.data;
}

export async function exportVisitorsCsv(params: {
  from?: string;
  to?: string;
  search?: string;
}) {
  const res = await apiClient.get('/api/visitors/export', {
    params,
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'visitors.csv';
  a.click();
  window.URL.revokeObjectURL(url);
}
