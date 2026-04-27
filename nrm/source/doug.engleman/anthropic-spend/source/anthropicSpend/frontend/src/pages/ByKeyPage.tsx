import { useEffect, useState } from 'react';
import { useSpendStore } from '../store/spendStore';
import { useUiStore } from '../store/uiStore';
import { DateRangePicker } from '../components/DateRangePicker';
import { KeyMultiSelect } from '../components/KeyMultiSelect';
import { SpendStackedBarChart } from '../components/SpendStackedBarChart';

export function ByKeyPage() {
  const { dailyBuckets, keySummaries, isLoading, fetchSpend } = useSpendStore();
  const { dateRange, timezone } = useUiStore();
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  useEffect(() => {
    fetchSpend(dateRange.start, dateRange.end, timezone);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-lg font-semibold text-heading">Spend by Key</h2>
        <DateRangePicker />
      </div>
      <div className="bg-white rounded-xl border border-stroke p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-heading mb-3">Filter Keys</h3>
        <KeyMultiSelect keys={keySummaries} selected={selectedKeys} onChange={setSelectedKeys} />
      </div>
      {isLoading ? (
        <div className="flex justify-center py-12">
          <span className="material-icons text-primary text-4xl animate-spin">refresh</span>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-stroke p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-heading mb-4">Daily Spend by Key</h3>
          <SpendStackedBarChart data={dailyBuckets} visibleKeys={selectedKeys} />
        </div>
      )}
    </div>
  );
}
