import { useState, type FormEvent } from 'react';
import { Search, AlertTriangle, Database, Layers } from 'lucide-react';
import { useLoadLookup } from '../hooks/useApi';
import { StatusBadge } from '../components/StatusBadge';
import { Timestamp } from '../components/Timestamp';
import { LoadingOverlay, ErrorMessage } from '../components/Feedback';
import type { ProcessedLoad, AnalyticsLog, ErrorLog } from '../types';

export function LoadLookup() {
  const [query, setQuery] = useState('');
  const { result, loading, error, notFound, lookup } = useLoadLookup();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (query.trim()) lookup(query.trim());
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Load Lookup</h1>
        <p className="text-sm text-gray-500 mt-0.5">Look up processing status for any load by Load ID</p>
      </div>

      {/* Search box */}
      <form onSubmit={handleSubmit} className="flex gap-3 max-w-xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Enter Load ID (e.g. 5475698)"
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            aria-label="Load ID"
            autoFocus
          />
        </div>
        <button
          type="submit"
          disabled={!query.trim() || loading}
          className="px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {/* States */}
      {loading && <LoadingOverlay message="Looking up load..." />}
      {error && <ErrorMessage message={error} />}
      {notFound && !loading && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-5 text-sm text-amber-700">
          <p className="font-semibold">Load not found</p>
          <p className="mt-1">No records found for <code className="font-mono bg-amber-100 px-1 rounded">{query}</code>. The load may not have been received yet, or the ID may be incorrect.</p>
        </div>
      )}

      {/* Result */}
      {result && !loading && (
        <LoadResult result={result} />
      )}
    </div>
  );
}

function LoadResult({ result }: { result: import('../types').LoadLookupResult }) {
  const { loadId, operational, analytics, errors } = result;

  return (
    <div className="space-y-5">

      {/* Summary row */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">Load ID</p>
            <p className="font-mono text-lg font-bold text-gray-900">{loadId}</p>
            {result.loadNumber && (
              <p className="text-sm text-gray-500 mt-0.5">Load Number: <span className="font-medium">{result.loadNumber}</span></p>
            )}
          </div>
          <div className="flex gap-6">
            <PathStatus label="Operational" record={operational} icon={<Database className="w-4 h-4" />} />
            <PathStatus label="Analytics" record={analytics} icon={<Layers className="w-4 h-4" />} />
          </div>
        </div>
      </div>

      {/* Two-column detail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <OperationalDetail record={operational} />
        <AnalyticsDetail record={analytics} />
      </div>

      {/* Errors */}
      {errors.length > 0 && <ErrorsDetail errors={errors} />}
    </div>
  );
}

function PathStatus({ label, record, icon }: { label: string; record: ProcessedLoad | AnalyticsLog | null; icon: React.ReactNode }) {
  const exists = record !== null;
  const status = record?.status;

  return (
    <div className="text-center">
      <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
        !exists ? 'bg-gray-100 text-gray-500' :
        status === 'Success' ? 'bg-green-100 text-green-700' :
        status === 'Failed' || status === 'DeadLettered' ? 'bg-red-100 text-red-700' :
        'bg-gray-100 text-gray-500'
      }`}>
        {icon}
        {!exists ? 'Not Processed' : status}
      </div>
      <p className="text-xs text-gray-400 mt-1">{label}</p>
    </div>
  );
}

function OperationalDetail({ record }: { record: ProcessedLoad | null }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
        <Database className="w-4 h-4 text-blue-500" />
        <h3 className="text-sm font-semibold text-gray-900">Operational Path (IBM i DB2)</h3>
      </div>
      <div className="px-5 py-4">
        {!record ? (
          <p className="text-sm text-gray-400 italic">No operational record found. Load may be in the queue or failed before reaching the processor.</p>
        ) : (
          <dl className="space-y-3">
            <DetailRow label="Status"><StatusBadge status={record.status} /></DetailRow>
            <DetailRow label="Load Number">{record.loadNumber ?? '—'}</DetailRow>
            <DetailRow label="Carrier SCAC">{record.carrierScac ?? '—'}</DetailRow>
            <DetailRow label="Stop Count">{record.stopCount?.toString() ?? '—'}</DetailRow>
            <DetailRow label="Load Timestamp"><Timestamp iso={record.timestamp} /></DetailRow>
            <DetailRow label="Processed At"><Timestamp iso={record.processedAt} /></DetailRow>
            <DetailRow label="Correlation ID">
              <span className="font-mono text-xs text-gray-500">{record.correlationId}</span>
            </DetailRow>
          </dl>
        )}
      </div>
    </div>
  );
}

function AnalyticsDetail({ record }: { record: AnalyticsLog | null }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
        <Layers className="w-4 h-4 text-purple-500" />
        <h3 className="text-sm font-semibold text-gray-900">Analytics Path (Fabric Lakehouse)</h3>
      </div>
      <div className="px-5 py-4">
        {!record ? (
          <p className="text-sm text-gray-400 italic">No analytics record found. Load may be in the analytics queue or pending Fabric write.</p>
        ) : (
          <dl className="space-y-3">
            <DetailRow label="Status"><StatusBadge status={record.status} /></DetailRow>
            <DetailRow label="Load Timestamp"><Timestamp iso={record.timestamp} /></DetailRow>
            <DetailRow label="Processed At"><Timestamp iso={record.processedAt} /></DetailRow>
            {record.fabricPath && (
              <DetailRow label="Fabric Path">
                <span className="font-mono text-xs text-gray-500 break-all">{record.fabricPath}</span>
              </DetailRow>
            )}
            <DetailRow label="Correlation ID">
              <span className="font-mono text-xs text-gray-500">{record.correlationId}</span>
            </DetailRow>
          </dl>
        )}
      </div>
    </div>
  );
}

function ErrorsDetail({ errors }: { errors: ErrorLog[] }) {
  return (
    <div className="bg-white rounded-xl border border-red-200 shadow-sm">
      <div className="px-5 py-4 border-b border-red-100 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-red-500" />
        <h3 className="text-sm font-semibold text-gray-900">Error History ({errors.length})</h3>
      </div>
      <div className="divide-y divide-gray-50">
        {errors.map(err => (
          <div key={err.id} className="px-5 py-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs font-semibold ${err.processorType === 'Operational' ? 'text-blue-600' : 'text-purple-600'}`}>
                    {err.processorType}
                  </span>
                  {err.isDeadLettered && <StatusBadge status="DeadLettered" />}
                  <span className="text-xs text-gray-400">Retries: {err.retryCount}</span>
                </div>
                <p className="text-sm text-red-700 font-medium">{err.errorType}</p>
                <p className="text-xs text-gray-500 mt-0.5">{err.errorMessage}</p>
              </div>
              <div className="text-xs text-gray-400 whitespace-nowrap">
                <Timestamp iso={err.timestamp} relative />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="text-gray-400 shrink-0">{label}</dt>
      <dd className="text-gray-800 text-right">{children}</dd>
    </div>
  );
}
