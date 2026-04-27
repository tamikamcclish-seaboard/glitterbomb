import { CheckCircle, AlertTriangle, TrendingUp, RefreshCw, Layers } from 'lucide-react';
import { useDashboardSummary, useRecentErrors, useRecentLoads } from '../hooks/useApi';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingOverlay, ErrorMessage } from '../components/Feedback';
import { Timestamp } from '../components/Timestamp';

export function MonitoringDashboard() {
  const { data, loading, error, refresh } = useDashboardSummary(30_000);
  const { data: errorsPage } = useRecentErrors(1, 10);

  if (loading && !data) return <LoadingOverlay message="Loading dashboard..." />;
  if (error && !data) return <ErrorMessage message={error} onRetry={refresh} />;
  if (!data) return null;

  const { today, polling } = data;

  return (
    <div className="space-y-5">

      {/* Header + inline polling bar */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Integration Monitor</h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <div className={`w-2 h-2 rounded-full ${polling.lastPollStatus === 'Success' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span>Poll <Timestamp iso={polling.lastPollTimestamp} relative /></span>
            <span className="text-gray-300">·</span>
            <span>{polling.loadsFoundCount} found</span>
          </div>
          <button
            onClick={refresh}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-gray-500"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI cards — single row */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Received"
          value={today.totalReceived.toLocaleString()}
          icon={<TrendingUp className="w-4 h-4" />}
          variant="default"
        />
        <StatCard
          label="Success Rate"
          value={`${today.successRate.toFixed(1)}%`}
          sub={`${today.operationalSuccess} op · ${today.analyticsSuccess} analytics`}
          icon={<CheckCircle className="w-4 h-4" />}
          variant={today.successRate >= 99 ? 'success' : today.successRate >= 95 ? 'warning' : 'danger'}
        />
        <StatCard
          label="Failed"
          value={today.failed.toLocaleString()}
          icon={<AlertTriangle className="w-4 h-4" />}
          variant={today.failed === 0 ? 'success' : today.failed < 10 ? 'warning' : 'danger'}
        />
        <StatCard
          label="Duplicates"
          value={today.duplicates.toLocaleString()}
          icon={<Layers className="w-4 h-4" />}
          variant="default"
        />
      </div>

      {/* 24h trend chart */}
      {data.processingTrend.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">24-Hour Trend</h2>
            <span className="text-xs text-gray-400">red = &gt;5% failures</span>
          </div>
          <div className="flex items-end gap-px h-16" aria-label="Hourly processing trend">
            {data.processingTrend.map((pt, i) => {
              const max = Math.max(...data.processingTrend.map(p => p.received), 1);
              const heightPct = (pt.received / max) * 100;
              const failPct = pt.received > 0 ? (pt.failed / pt.received) * 100 : 0;
              return (
                <div
                  key={i}
                  className="flex-1 flex flex-col justify-end"
                  title={`${new Date(pt.hour).getHours()}:00 — ${pt.received} recv, ${pt.failed} fail`}
                >
                  <div
                    className={`rounded-sm ${failPct > 5 ? 'bg-red-400' : 'bg-blue-400'} min-h-[2px]`}
                    style={{ height: `${Math.max(heightPct, 2)}%` }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Errors */}
      <section className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">Errors</h2>
          {errorsPage && errorsPage.total > 0 && (
            <span className="text-xs text-gray-400">{errorsPage.total} total</span>
          )}
        </div>
        {(!errorsPage || errorsPage.items.length === 0) ? (
          <div className="px-4 py-6 text-center text-sm text-green-600 font-medium">✓ No recent errors</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-400 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Load ID</th>
                  <th className="px-4 py-2 text-left font-medium">Path</th>
                  <th className="px-4 py-2 text-left font-medium">Error</th>
                  <th className="px-4 py-2 text-left font-medium">Status</th>
                  <th className="px-4 py-2 text-left font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {errorsPage.items.map(err => (
                  <tr key={err.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-mono text-xs text-gray-700">{err.loadId}</td>
                    <td className="px-4 py-2">
                      <span className={`text-xs font-medium ${err.processorType === 'Operational' ? 'text-blue-600' : 'text-purple-600'}`}>
                        {err.processorType}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-gray-600 max-w-xs truncate" title={err.errorMessage}>
                      {err.errorMessage}
                    </td>
                    <td className="px-4 py-2">
                      <StatusBadge status={err.isDeadLettered ? 'DeadLettered' : 'Failed'} />
                    </td>
                    <td className="px-4 py-2 text-gray-400 whitespace-nowrap">
                      <Timestamp iso={err.timestamp} relative />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Loads */}
      <RecentProcessedLoads />
    </div>
  );
}

function RecentProcessedLoads() {
  const { data, loading } = useRecentLoads();

  return (
    <section className="bg-white rounded-xl border border-gray-200 shadow-sm">
      <div className="px-4 py-3 border-b border-gray-100">
        <h2 className="text-sm font-semibold text-gray-900">Recent Loads</h2>
      </div>
      {loading ? (
        <LoadingOverlay message="Loading..." />
      ) : !data || data.items.length === 0 ? (
        <div className="px-4 py-6 text-center text-sm text-gray-400">No loads processed yet</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-gray-400 border-b border-gray-100">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Load ID</th>
                <th className="px-4 py-2 text-left font-medium">Load #</th>
                <th className="px-4 py-2 text-left font-medium">Carrier</th>
                <th className="px-4 py-2 text-left font-medium">Stops</th>
                <th className="px-4 py-2 text-left font-medium">Status</th>
                <th className="px-4 py-2 text-left font-medium">Processed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data.items.map(load => (
                <tr key={load.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 font-mono text-xs text-gray-700">{load.loadId}</td>
                  <td className="px-4 py-2 text-gray-700">{load.loadNumber ?? '—'}</td>
                  <td className="px-4 py-2 text-gray-600">{load.carrierScac ?? '—'}</td>
                  <td className="px-4 py-2 text-gray-600">{load.stopCount ?? '—'}</td>
                  <td className="px-4 py-2"><StatusBadge status={load.status} /></td>
                  <td className="px-4 py-2 text-gray-400 whitespace-nowrap">
                    <Timestamp iso={load.processedAt} relative />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
