import type { DashboardSummary, LoadLookupResult, PagedResult, ProcessedLoad, ErrorLog } from '../types';

// --------------------------------------------------
// 1,000 realistic mock load records
// --------------------------------------------------

const now = new Date();
const iso = (minutesAgo: number) => new Date(now.getTime() - minutesAgo * 60_000).toISOString();

const carriers = ['SWFT', 'JBHT', 'SNDR', 'WERN', 'KLLM', 'PRME', 'USXP', 'CRST', 'HTLD', 'KNIG'];

// Deterministic pseudo-random (seeded by index) so data is stable across refreshes
function seeded(n: number) { return ((n * 9301 + 49297) % 233280) / 233280; }

function makeLoad(i: number): ProcessedLoad {
  const r = seeded(i);
  const minutesAgo = Math.floor(i * 1.4);         // spread across ~24h
  const isDupe = r > 0.97;                          // ~3% dupes
  return {
    id: `pl-${i}`,
    loadId: String(5470000 + i),                    // 7-digit like "5470001"
    loadNumber: `LN-${100000 + i}`,
    timestamp: iso(minutesAgo + 2),
    processedAt: iso(minutesAgo),
    correlationId: `c-${i}-${Math.floor(r * 99999)}`,
    status: isDupe ? 'Duplicate' : 'Success',
    carrierScac: carriers[i % carriers.length],
    stopCount: 2 + (i % 5),
    processorType: 'Operational',
  };
}

const allLoads: ProcessedLoad[] = Array.from({ length: 1000 }, (_, i) => makeLoad(i + 1));

// Build a lookup map for O(1) search
const loadMap = new Map<string, ProcessedLoad>();
for (const l of allLoads) {
  loadMap.set(l.loadId, l);
  loadMap.set(l.loadNumber, l);
}

// --------------------------------------------------
// Errors � scattered through the dataset
// --------------------------------------------------
const errorTemplates: Array<{ msg: string; type: string; proc: 'Operational' | 'Analytics'; dl: boolean }> = [
  { msg: 'ODBC connection timed out after 30s � IBM i gateway unreachable',      type: 'Db2ConnectionException',   proc: 'Operational', dl: true  },
  { msg: 'Fabric API returned 429 Too Many Requests � throttled',                type: 'FabricThrottleException',  proc: 'Analytics',   dl: false },
  { msg: 'XML parse error: unexpected end of input at line 847',                  type: 'XmlParseException',        proc: 'Operational', dl: true  },
  { msg: 'Duplicate key violation on MG_Load_General.LOAD_ID',                   type: 'Db2ConstraintViolation',   proc: 'Operational', dl: true  },
  { msg: 'Fabric token expired � re-auth required',                               type: 'FabricAuthException',      proc: 'Analytics',   dl: false },
  { msg: 'Service Bus message lock expired before processing completed',          type: 'MessageLockLostException', proc: 'Operational', dl: false },
  { msg: 'Timeout writing to PRKFLIB.MG_Load_Event � query exceeded 60s',        type: 'Db2TimeoutException',      proc: 'Operational', dl: true  },
  { msg: 'Fabric Lakehouse write failed � insufficient capacity units',           type: 'FabricCapacityException',  proc: 'Analytics',   dl: true  },
];

const recentErrors: ErrorLog[] = errorTemplates.map((t, i) => ({
  id: `err-${i + 1}`,
  loadId: String(5470000 + (i * 97 + 42)),   // scattered load IDs
  timestamp: iso(i * 37 + 5),
  errorMessage: t.msg,
  errorType: t.type,
  processorType: t.proc,
  correlationId: `c-err-${i}`,
  retryCount: Math.min(i, 3),
  isDeadLettered: t.dl,
}));

// --------------------------------------------------
// Trend � 24h hourly buckets
// --------------------------------------------------
const trend = Array.from({ length: 24 }, (_, i) => {
  const hour = new Date(now.getTime() - (23 - i) * 3600_000);
  const h = hour.getHours();
  const isBiz = h >= 6 && h <= 18;
  const base = isBiz ? 200 + Math.floor(seeded(i + 100) * 150) : 15 + Math.floor(seeded(i + 200) * 35);
  return {
    hour: hour.toISOString(),
    received: base,
    failed: Math.floor(seeded(i + 300) * (isBiz ? 4 : 1)),
  };
});

const totalToday = allLoads.filter(l => l.status === 'Success').length;
const dupesToday = allLoads.filter(l => l.status === 'Duplicate').length;
const failedToday = recentErrors.length;

const summaryData: DashboardSummary = {
  today: {
    totalReceived: allLoads.length,
    operationalSuccess: totalToday,
    analyticsSuccess: totalToday - 2,
    failed: failedToday,
    duplicates: dupesToday,
    successRate: +(((totalToday) / allLoads.length) * 100).toFixed(1),
  },
  last24h: {
    totalReceived: 5_832,
    failed: failedToday,
    successRate: 99.9,
  },
  last7d: {
    totalReceived: 38_410,
    failed: 14,
    avgPerDay: 5_487,
  },
  polling: {
    id: 'ps-1',
    lastPollTimestamp: iso(3),
    lastPollStatus: 'Success',
    loadsFoundCount: 247,
    loadsMissedCount: 2,
  },
  recentErrors: recentErrors.slice(0, 5),
  processingTrend: trend,
};

// --------------------------------------------------
function delay(ms = 200) {
  return new Promise<void>(r => setTimeout(r, ms + Math.random() * 100));
}

// --------------------------------------------------
// Public API
// --------------------------------------------------

export async function fetchSummary(): Promise<DashboardSummary> {
  await delay();
  return structuredClone(summaryData);
}

export async function fetchRecentLoads(page: number, pageSize: number): Promise<PagedResult<ProcessedLoad>> {
  await delay();
  const start = (page - 1) * pageSize;
  return {
    items: allLoads.slice(start, start + pageSize),
    total: allLoads.length,
    page,
    pageSize,
  };
}

export async function fetchRecentErrors(page: number, pageSize: number): Promise<PagedResult<ErrorLog>> {
  await delay();
  const start = (page - 1) * pageSize;
  return {
    items: recentErrors.slice(start, start + pageSize),
    total: recentErrors.length,
    page,
    pageSize,
  };
}

export async function fetchLoadLookup(queryId: string): Promise<LoadLookupResult | null> {
  await delay(250);
  const match = loadMap.get(queryId);
  if (!match) return null;

  const errorsForLoad = recentErrors.filter(e => e.loadId === match.loadId);

  return {
    loadId: match.loadId,
    loadNumber: match.loadNumber,
    operational: match,
    analytics: {
      id: `al-${match.id}`,
      loadId: match.loadId,
      timestamp: match.timestamp,
      processedAt: iso(1),
      correlationId: match.correlationId,
      status: 'Success',
      fabricPath: `Files/Bronze/Transportation/Loads/2026/04/16/${match.loadId}.parquet`,
      processorType: 'Analytics',
    },
    errors: errorsForLoad,
  };
}
