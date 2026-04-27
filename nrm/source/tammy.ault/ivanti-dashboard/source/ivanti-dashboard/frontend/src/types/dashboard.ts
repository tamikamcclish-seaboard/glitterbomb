export interface Incident {
  ticketId: string;
  title: string;
  description: string;
  status: string;
  owner: string;
  priority: string;
  createdDate: string;
  lastUpdated: string;
}

export interface Problem {
  ticketId: string;
  title: string;
  description: string;
  status: string;
  owner: string;
  createdDate: string;
  lastUpdated: string;
}

export interface DashboardData {
  incidents: Incident[];
  problems: Problem[];
  lastRefresh: string;
}

export interface RefreshStatus {
  lastRefresh: string;
  status: 'success' | 'failure';
  nextScheduled: string;
}
