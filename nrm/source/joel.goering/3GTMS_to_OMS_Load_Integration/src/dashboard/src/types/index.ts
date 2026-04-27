// ============================================================
// Domain types matching CosmosDB container documents
// ============================================================

export type ProcessingStatus = 'Success' | 'Failed' | 'Duplicate' | 'DeadLettered';
export type ProcessorType = 'Operational' | 'Analytics';

/** CosmosDB ProcessedLoads container document */
export interface ProcessedLoad {
  id: string;
  loadId: string;
  loadNumber: string;
  timestamp: string;          // ISO 8601 — load event time from 3GTMS
  processedAt: string;        // ISO 8601 — when this function processed it
  correlationId: string;
  status: ProcessingStatus;
  carrierScac?: string;
  stopCount?: number;
  processorType: 'Operational';
}

/** CosmosDB AnalyticsLog container document */
export interface AnalyticsLog {
  id: string;
  loadId: string;
  timestamp: string;
  processedAt: string;
  correlationId: string;
  status: ProcessingStatus;
  fabricPath?: string;
  processorType: 'Analytics';
}

/** CosmosDB ErrorLog container document */
export interface ErrorLog {
  id: string;
  loadId: string;
  timestamp: string;
  errorMessage: string;
  errorType: string;
  processorType: ProcessorType;
  correlationId: string;
  retryCount: number;
  isDeadLettered: boolean;
}

/** CosmosDB PollingState container document */
export interface PollingState {
  id: string;
  lastPollTimestamp: string;
  lastPollStatus: 'Success' | 'Failed';
  loadsFoundCount: number;
  loadsMissedCount: number;
}

// ============================================================
// API response shapes from Dashboard API Functions
// ============================================================

export interface DashboardSummary {
  today: {
    totalReceived: number;
    operationalSuccess: number;
    analyticsSuccess: number;
    failed: number;
    duplicates: number;
    successRate: number;           // 0-100
  };
  last24h: {
    totalReceived: number;
    failed: number;
    successRate: number;
  };
  last7d: {
    totalReceived: number;
    failed: number;
    avgPerDay: number;
  };
  polling: PollingState;
  recentErrors: ErrorLog[];
  processingTrend: TrendPoint[];   // last 24h in 1h buckets
}

export interface TrendPoint {
  hour: string;                    // ISO timestamp for the bucket start
  received: number;
  failed: number;
}

export interface LoadLookupResult {
  loadId: string;
  loadNumber?: string;
  operational: ProcessedLoad | null;
  analytics: AnalyticsLog | null;
  errors: ErrorLog[];
}

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  continuationToken?: string;
}
