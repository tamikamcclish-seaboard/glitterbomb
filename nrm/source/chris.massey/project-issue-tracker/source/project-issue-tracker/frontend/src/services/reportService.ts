import { apiClient } from './apiClient';

export interface ReportMilestone {
  name: string;
  status: string;
  startDate?: string;
  targetEndDate?: string;
}

export interface ReportIssue {
  issueRef: string;
  title: string;
  status: string;
  severity: string;
  priority: string;
  assigneeUpn?: string;
  milestoneName?: string;
  category: string;
  createdDate: string;
}

export interface ProjectStatusReport {
  projectCode: string;
  projectName: string;
  status: string;
  projectManagerUpn?: string;
  teamNames: string[];
  startDate?: string;
  targetEndDate?: string;
  milestones: ReportMilestone[];
  issues: ReportIssue[];
}

export const reportService = {
  getStatusReport: (projectId: number): Promise<ProjectStatusReport> =>
    apiClient.get<ProjectStatusReport>(`/projects/${projectId}/reports/status`).then(r => r.data),
};
