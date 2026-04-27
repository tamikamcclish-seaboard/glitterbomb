import { useUiStore } from '../store/uiStore';
import { useSpendStore } from '../store/spendStore';

const PRESETS = [
  { id: '7d', label: '7 days', days: 7 },
  { id: '30d', label: '30 days', days: 30 },
  { id: '90d', label: '90 days', days: 90 },
] as const;
type Preset = '7d' | '30d' | '90d' | 'custom';

export function DateRangePicker() {
  const { dateRange, setDateRange, timezone } = useUiStore();
  const { fetchSpend } = useSpendStore();

  const applyPreset = (days: number, preset: Preset) => {
    const end = new Date().toISOString().split('T')[0];
    const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const range = { start, end, preset };
    setDateRange(range);
    fetchSpend(start, end, timezone);
  };

  const handleCustomChange = (field: 'start' | 'end', val: string) => {
    const range = { ...dateRange, [field]: val, preset: 'custom' as Preset };
    setDateRange(range);
    fetchSpend(range.start, range.end, timezone);
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {PRESETS.map(p => (
        <button key={p.id} onClick={() => applyPreset(p.days, p.id)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            dateRange.preset === p.id
              ? 'bg-primary text-white'
              : 'bg-white border border-stroke text-body-text hover:border-primary hover:text-primary'
          }`}>
          {p.label}
        </button>
      ))}
      <div className="flex items-center gap-1 text-sm text-body-text/60">
        <input type="date" value={dateRange.start} onChange={e => handleCustomChange('start', e.target.value)}
          className="border border-stroke rounded px-2 py-1 text-sm text-body-text focus:border-primary focus:outline-none" />
        <span>–</span>
        <input type="date" value={dateRange.end} onChange={e => handleCustomChange('end', e.target.value)}
          className="border border-stroke rounded px-2 py-1 text-sm text-body-text focus:border-primary focus:outline-none" />
      </div>
    </div>
  );
}
