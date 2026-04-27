import { useEffect } from 'react';
import { useSpendStore } from '../store/spendStore';
import { useUiStore } from '../store/uiStore';
import { DateRangePicker } from '../components/DateRangePicker';
import { SummaryCard } from '../components/SummaryCard';
import { SpendLineChart } from '../components/SpendLineChart';
import { TopKeysTable } from '../components/TopKeysTable';
import { DateTime } from 'luxon';

function calcMtdSpend(buckets: { date: string; totalSpendUsd: number }[], tz: string) {
  const now = DateTime.now().setZone(tz);
  const monthStart = now.startOf('month').toISODate()!;
  return buckets.filter(b => b.date >= monthStart).reduce((s, b) => s + b.totalSpendUsd, 0);
}

function calcPriorMonthSpend(buckets: { date: string; totalSpendUsd: number }[], tz: string) {
  const now = DateTime.now().setZone(tz);
  const priorStart = now.minus({ months: 1 }).startOf('month').toISODate()!;
  const priorEnd = now.minus({ months: 1 }).endOf('month').toISODate()!;
  return buckets.filter(b => b.date >= priorStart && b.date <= priorEnd).reduce((s, b) => s + b.totalSpendUsd, 0);
}

export function OverviewPage() {
  const { dailyBuckets, keySummaries, isLoading, error, fetchSpend } = useSpendStore();
  const { dateRange, timezone } = useUiStore();

  useEffect(() => {
    fetchSpend(dateRange.start, dateRange.end, timezone);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = dailyBuckets.reduce((s, b) => s + b.totalSpendUsd, 0);
  const mtd = calcMtdSpend(dailyBuckets, timezone);
  const prior = calcPriorMonthSpend(dailyBuckets, timezone);
  const topKeys = [...keySummaries].sort((a, b) => b.spendUsd - a.spendUsd).slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-lg font-semibold text-heading">Overview</h2>
        <DateRangePicker />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{error}</div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <span className="material-icons text-primary text-4xl animate-spin">refresh</span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <SummaryCard label="Total (Selected Period)" value={`$${total.toFixed(2)}`}
              subtext={`${dailyBuckets.length} days`} icon="paid" accent />
            <SummaryCard label="Month to Date" value={`$${mtd.toFixed(2)}`} icon="calendar_month" />
            <SummaryCard label="Prior Month" value={`$${prior.toFixed(2)}`} icon="history" />
          </div>

          <div className="bg-white rounded-xl border border-stroke p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-heading mb-4">Daily Spend</h3>
            <SpendLineChart data={dailyBuckets} />
          </div>

          <div className="bg-white rounded-xl border border-stroke p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-heading mb-4">Top Keys by Spend</h3>
            <TopKeysTable keys={topKeys} />
          </div>
        </>
      )}
    </div>
  );
}
