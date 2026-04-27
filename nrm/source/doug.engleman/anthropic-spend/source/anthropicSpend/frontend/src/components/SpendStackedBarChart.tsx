import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { DailyBucket } from '../store/spendStore';

const COLORS = ['#02519B', '#F0682E', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899', '#84CC16', '#6366F1'];

interface Props { data: DailyBucket[]; visibleKeys: string[]; }

export function SpendStackedBarChart({ data, visibleKeys }: Props) {
  if (!data.length) return (
    <div className="h-64 flex items-center justify-center text-body-text/40 text-sm">No data</div>
  );
  const allKeys = Array.from(new Set(data.flatMap(d => Object.keys(d.byKey))));
  const filtered = allKeys.filter(k => visibleKeys.length === 0 || visibleKeys.includes(k));
  const chartData = data.map(d => ({
    date: d.date.slice(5),
    ...Object.fromEntries(filtered.map(k => [k, parseFloat((d.byKey[k] ?? 0).toFixed(4))])),
  }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E3E3E3" />
        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${v}`} />
        <Tooltip formatter={(v) => `$${typeof v === 'number' ? v.toFixed(4) : v}`} />
        <Legend wrapperStyle={{ fontSize: 11 }} formatter={k => k.slice(-8)} />
        {filtered.map((k, i) => (
          <Bar key={k} dataKey={k} stackId="spend" fill={COLORS[i % COLORS.length]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
