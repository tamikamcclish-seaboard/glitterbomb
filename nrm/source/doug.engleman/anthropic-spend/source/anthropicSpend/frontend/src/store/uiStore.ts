import { create } from 'zustand';

type TabId = 'overview' | 'by-key' | 'groups' | 'key-management';
type TzOption = 'UTC' | 'America/Chicago';

function defaultDateRange() {
  const end = new Date().toISOString().split('T')[0];
  const start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  return { start, end, preset: '30d' as const };
}

interface UiState {
  activeTab: TabId;
  timezone: TzOption;
  dateRange: { start: string; end: string; preset: '7d' | '30d' | '90d' | 'custom' };
  selectedKeys: string[];
  selectedGroup: string | null;
  topNCount: number;
  setActiveTab: (tab: TabId) => void;
  setTimezone: (tz: TzOption) => void;
  setDateRange: (range: UiState['dateRange']) => void;
  setSelectedKeys: (keys: string[]) => void;
  setSelectedGroup: (groupId: string | null) => void;
  setTopNCount: (n: number) => void;
}

export const useUiStore = create<UiState>((set) => ({
  activeTab: 'overview',
  timezone: 'America/Chicago',
  dateRange: defaultDateRange(),
  selectedKeys: [],
  selectedGroup: null,
  topNCount: 10,
  setActiveTab: (tab) => set({ activeTab: tab }),
  setTimezone: (tz) => set({ timezone: tz }),
  setDateRange: (range) => set({ dateRange: range }),
  setSelectedKeys: (keys) => set({ selectedKeys: keys }),
  setSelectedGroup: (groupId) => set({ selectedGroup: groupId }),
  setTopNCount: (n) => set({ topNCount: n }),
}));
