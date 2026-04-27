export interface StatusBreakdown {
  status: string;
  count: number;
}

export interface AgingDocument {
  id: number;
  name: string;
  documentType: string;
  currentStatus: string;
  daysAging: number;
}

export interface ReportMetrics {
  avgResponseTimeDays: number | null;
  totalDocuments: number;
  agingDocumentCount: number;
  statusBreakdown: StatusBreakdown[];
  agingDocuments: AgingDocument[];
}

export interface AgingNotification {
  agingCount: number;
  thresholdDays: number;
  agingDocuments: AgingDocument[];
}
