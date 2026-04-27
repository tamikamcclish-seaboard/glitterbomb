import { useUiStore } from '../store/uiStore';
import { useSpendStore } from '../store/spendStore';

type TzOption = 'UTC' | 'America/Chicago';
const TZ_LABELS: Record<TzOption, string> = {
  'UTC': 'UTC',
  'America/Chicago': 'US Central',
};

export function TimezoneDropdown() {
  const { timezone, setTimezone, dateRange } = useUiStore();
  const { fetchSpend } = useSpendStore();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const tz = e.target.value as TzOption;
    setTimezone(tz);
    fetchSpend(dateRange.start, dateRange.end, tz);
  };

  return (
    <select
      value={timezone}
      onChange={handleChange}
      className="bg-white/20 text-white text-sm rounded px-2 py-1 border border-white/30 cursor-pointer"
      aria-label="Time zone"
    >
      {(Object.keys(TZ_LABELS) as TzOption[]).map(tz => (
        <option key={tz} value={tz} className="text-body-text">{TZ_LABELS[tz]}</option>
      ))}
    </select>
  );
}
