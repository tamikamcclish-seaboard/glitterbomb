import apiClient from './apiClient';
import type { CommentEntry } from '../types/document';

export async function addComment(documentId: number, body: string): Promise<CommentEntry> {
  const res = await apiClient.post<CommentEntry>(`/api/documents/${documentId}/comments`, { body });
  return res.data;
}
