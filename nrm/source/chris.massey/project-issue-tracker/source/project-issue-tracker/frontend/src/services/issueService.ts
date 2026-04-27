import { apiClient } from './apiClient';

export interface CreateIssueRequest {
  title: string;
  description?: string;
  severity: string;
  priority: string;
  category: string;
  status?: string;
  assigneeUpn?: string;
  milestoneId?: number;
}

export interface UpdateIssueRequest {
  title: string;
  description?: string;
  status: string;
  severity: string;
  priority: string;
  category: string;
  assigneeUpn?: string;
  milestoneId?: number;
  resolutionNotes?: string;
  rowVersion: string;
}

export interface IssueSummary {
  id: number;
  issueNumber: number;
  projectId: number;
  title: string;
  status: string;
  severity: string;
  priority: string;
  category: string;
  assigneeUpn?: string;
  createdByUpn: string;
  createdDate: string;
  milestoneName?: string;
  rowVersion: string;
}

export interface IssueDetail {
  id: number;
  issueNumber: number;
  projectId: number;
  title: string;
  description?: string;
  status: string;
  severity: string;
  priority: string;
  category: string;
  assigneeUpn?: string;
  createdByUpn: string;
  createdDate: string;
  resolvedByUpn?: string;
  resolvedDate?: string;
  resolutionNotes?: string;
  milestoneId?: number;
  milestoneName?: string;
  rowVersion: string;
}

export interface IssueComment {
  id: number;
  issueId: number;
  authorUpn: string;
  authorDisplayName?: string;
  body: string;
  createdDate: string;
}

export interface IssueFilter {
  status?: string;
  severity?: string;
  priority?: string;
  category?: string;
  milestoneId?: number;
  assigneeUpn?: string;
  from?: string;
  to?: string;
  search?: string;
}

export const issueService = {
  getIssues: (projectId: number, filter: IssueFilter): Promise<IssueSummary[]> => {
    const params = Object.fromEntries(
      Object.entries(filter).filter(([, v]) => v !== undefined && v !== '')
    );
    return apiClient
      .get<IssueSummary[]>(`/projects/${projectId}/issues`, { params })
      .then(r => r.data);
  },

  getIssueByNumber: (projectId: number, issueNumber: number): Promise<IssueDetail> =>
    apiClient
      .get<IssueDetail>(`/projects/${projectId}/issues/number/${issueNumber}`)
      .then(r => r.data),

  getComments: (projectId: number, issueId: number): Promise<IssueComment[]> =>
    apiClient
      .get<IssueComment[]>(`/projects/${projectId}/issues/${issueId}/comments`)
      .then(r => r.data),

  addComment: (projectId: number, issueId: number, body: string): Promise<IssueComment> =>
    apiClient
      .post<IssueComment>(`/projects/${projectId}/issues/${issueId}/comments`, { body })
      .then(r => r.data),

  patchIssueStatus: (
    projectId: number,
    issueId: number,
    status: string,
    rowVersion: string,
  ): Promise<IssueDetail> =>
    apiClient
      .patch<IssueDetail>(`/projects/${projectId}/issues/${issueId}/status`, { status, rowVersion })
      .then(r => r.data),

  createIssue: (projectId: number, data: CreateIssueRequest): Promise<IssueDetail> =>
    apiClient
      .post<IssueDetail>(`/projects/${projectId}/issues`, data)
      .then(r => r.data),

  updateIssue: (projectId: number, issueId: number, data: UpdateIssueRequest): Promise<IssueDetail> =>
    apiClient
      .put<IssueDetail>(`/projects/${projectId}/issues/${issueId}`, data)
      .then(r => r.data),
};
