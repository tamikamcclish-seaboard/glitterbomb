import { apiClient } from './apiClient';

export interface Attachment {
  id: number;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  attachmentType: 'File' | 'Email';
  isResolutionAttachment: boolean;
  uploadedByUpn: string;
  uploadedDate: string;
}

export const attachmentService = {
  list: (projectId: number, issueId: number) =>
    apiClient
      .get<Attachment[]>(`/projects/${projectId}/issues/${issueId}/attachments`)
      .then((r) => r.data),

  upload: (projectId: number, issueId: number, file: File, isResolutionAttachment = false) => {
    const form = new FormData();
    form.append('file', file);
    return apiClient
      .post<Attachment>(
        `/projects/${projectId}/issues/${issueId}/attachments?isResolutionAttachment=${isResolutionAttachment}`,
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )
      .then((r) => r.data);
  },

  downloadUrl: (projectId: number, issueId: number, attachmentId: number) =>
    `/api/projects/${projectId}/issues/${issueId}/attachments/${attachmentId}/download`,

  delete: (projectId: number, issueId: number, attachmentId: number) =>
    apiClient
      .delete(`/projects/${projectId}/issues/${issueId}/attachments/${attachmentId}`)
      .then((r) => r.data),
};
