import { create } from 'zustand';
import { getSpend, getKeys, refreshSpend } from '../services/spendService';

export interface DailyBucket { date: string; totalSpendUsd: number; byKey: Record<string, number>; }
export interface KeySummary { id: string; displayName: string | null; groupId: string | null; groupName: string | null; spendUsd: number; }

interface SpendState {
  dailyBuckets: DailyBucket[];
  keySummaries: KeySummary[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  lastRefreshed: string | null;
  fetchSpend: (start: string, end: string, tz: string) => Promise<void>;
  refresh: (start: string, end: string, tz: string) => Promise<void>;
  updateKeyGroup: (keyId: string, groupId: string | null, groupName: string | null) => void;
  clearError: () => void;
}

export const useSpendStore = create<SpendState>((set) => ({
  dailyBuckets: [], keySummaries: [], isLoading: false, isRefreshing: false, error: null, lastRefreshed: null,

  fetchSpend: async (start, end, tz) => {
    set({ isLoading: true, error: null });
    try {
      const [buckets, keys] = await Promise.all([getSpend(start, end, tz), getKeys(start, end, tz)]);
      set({ dailyBuckets: buckets, keySummaries: keys, isLoading: false, lastRefreshed: new Date().toISOString() });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load spend data';
      set({ isLoading: false, error: message });
    }
  },

  refresh: async (start, end, tz) => {
    set({ isRefreshing: true, error: null });
    try {
      const result = await refreshSpend(start, end, tz);
      set({ dailyBuckets: result.buckets, isRefreshing: false, lastRefreshed: new Date().toISOString() });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Refresh failed';
      set({ isRefreshing: false, error: message });
    }
  },

  updateKeyGroup: (keyId, groupId, groupName) => set(s => ({
    keySummaries: s.keySummaries.map(k =>
      k.id === keyId ? { ...k, groupId, groupName } : k
    ),
  })),

  clearError: () => set({ error: null }),
}));
