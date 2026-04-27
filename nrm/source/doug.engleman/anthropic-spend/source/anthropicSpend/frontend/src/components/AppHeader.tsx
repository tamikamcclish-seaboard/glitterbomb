import { useSpendStore } from '../store/spendStore';
import { useUiStore } from '../store/uiStore';
import { useAuthStore } from '../store/authStore';
import { TabNav } from './TabNav';
import { TimezoneDropdown } from './TimezoneDropdown';
import { DateTime } from 'luxon';

export function AppHeader() {
  const { isRefreshing, refresh, lastRefreshed } = useSpendStore();
  const { dateRange, timezone } = useUiStore();
  const { masked, disconnect } = useAuthStore();

  const lastRefreshedDisplay = lastRefreshed
    ? DateTime.fromISO(lastRefreshed).setZone(timezone).toFormat('MMM d, yyyy h:mm a ZZZZ')
    : 'Never';

  const handleRefresh = () => {
    refresh(dateRange.start, dateRange.end, timezone);
  };

  return (
    <header className="bg-header-bg border-b border-stroke sticky top-0 z-10">
      <div className="px-6 py-3 flex items-center justify-between"
           style={{ background: 'linear-gradient(135deg, #02519B 0%, #0366c3 100%)' }}>
        <div className="flex items-center gap-3">
          <span className="material-icons text-white text-2xl">insights</span>
          <h1 className="text-xl font-bold text-white">Claude API Spend</h1>
        </div>
        <div className="flex items-center gap-4">
          {masked && (
            <span className="text-white/70 text-sm font-mono">
              Key: {masked}
            </span>
          )}
          <TimezoneDropdown />
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded text-sm transition-colors disabled:opacity-50"
          >
            <span className={`material-icons text-sm ${isRefreshing ? 'animate-spin' : ''}`}>refresh</span>
            {isRefreshing ? 'Refreshing…' : 'Refresh Data'}
          </button>
          <button onClick={disconnect} className="text-white/60 hover:text-white text-sm transition-colors">
            <span className="material-icons text-sm">logout</span>
          </button>
        </div>
      </div>
      <TabNav />
      <div className="px-6 py-1 text-xs text-body-text/60">
        Last refreshed: {lastRefreshedDisplay}
      </div>
    </header>
  );
}
