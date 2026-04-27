import { useEffect, useState } from 'react';
import { useSpendStore } from '../store/spendStore';
import { useGroupStore } from '../store/groupStore';
import { useUiStore } from '../store/uiStore';
import { DateRangePicker } from '../components/DateRangePicker';
import { GroupSelector } from '../components/GroupSelector';
import { SummaryCard } from '../components/SummaryCard';
import { SpendStackedBarChart } from '../components/SpendStackedBarChart';

export function GroupsPage() {
  const { dailyBuckets, keySummaries, isLoading, fetchSpend } = useSpendStore();
  const { groups, fetchGroups } = useGroupStore();
  const { dateRange, timezone } = useUiStore();
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);

  useEffect(() => {
    fetchSpend(dateRange.start, dateRange.end, timezone);
    fetchGroups();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredKeys = keySummaries.filter(k => {
    if (selectedGroup === null) return true;
    if (selectedGroup === '__ungrouped__') return k.groupId === null;
    return k.groupId === selectedGroup;
  });
  const filteredKeyIds = filteredKeys.map(k => k.id);
  const groupTotal = filteredKeys.reduce((s, k) => s + k.spendUsd, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-lg font-semibold text-heading">Spend by Group</h2>
        <DateRangePicker />
      </div>
      <div className="bg-white rounded-xl border border-stroke p-5 shadow-sm">
        <GroupSelector groups={groups} selected={selectedGroup} onChange={setSelectedGroup} />
      </div>
      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SummaryCard label="Group Total" value={`$${groupTotal.toFixed(2)}`}
            subtext={`${filteredKeys.length} key(s)`} icon="folder" />
          <SummaryCard label="Keys in Group" value={String(filteredKeys.length)} icon="vpn_key" />
        </div>
      )}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <span className="material-icons text-primary text-4xl animate-spin">refresh</span>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-stroke p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-heading mb-4">Daily Spend</h3>
          <SpendStackedBarChart data={dailyBuckets} visibleKeys={filteredKeyIds} />
        </div>
      )}
    </div>
  );
}
