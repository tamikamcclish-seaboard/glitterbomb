import apiClient from './apiClient';
import type { DocumentListItem, DocumentDetail } from '../types/document';

export async function getDocuments(params?: {
  status?: string;
  type?: string;
  sort?: string;
  order?: string;
}): Promise<DocumentListItem[]> {
  const res = await apiClient.get<DocumentListItem[]>('/api/documents', { params });
  return res.data;
}

export async function getDocument(id: number): Promise<DocumentDetail> {
  const res = await apiClient.get<DocumentDetail>(`/api/documents/${id}`);
  return res.data;
}

export async function createDocument(data: {
  name: string;
  documentType: string;
  dateReceived: string;
  notes?: string;
}): Promise<DocumentDetail> {
  const res = await apiClient.post<DocumentDetail>('/api/documents', data);
  return res.data;
}

export async function updateStatus(id: number, comment?: string): Promise<DocumentDetail> {
  const res = await apiClient.put<DocumentDetail>(`/api/documents/${id}/status`, { comment });
  return res.data;
}
