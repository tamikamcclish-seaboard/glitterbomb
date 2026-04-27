export type DocumentStatus =
  | 'Received'
  | 'Under Review'
  | 'Feedback Sent'
  | 'Response Received'
  | 'Closed';

export type DocumentType =
  | 'Policy'
  | 'Requirement'
  | 'Prototype'
  | 'Test Plan'
  | 'Test Case';

export interface DocumentListItem {
  id: number;
  name: string;
  documentType: DocumentType;
  currentStatus: DocumentStatus;
  updatedAt: string;
}

export interface StatusHistoryEntry {
  id: number;
  status: DocumentStatus;
  changedBy: string;
  changedAt: string;
  comment: string | null;
}

export interface CommentEntry {
  id: number;
  body: string;
  authorName: string;
  authorEmail: string;
  createdAt: string;
}

export interface DocumentDetail {
  id: number;
  name: string;
  documentType: DocumentType;
  dateReceived: string;
  notes: string | null;
  currentStatus: DocumentStatus;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  statusHistory: StatusHistoryEntry[];
  comments: CommentEntry[];
}
