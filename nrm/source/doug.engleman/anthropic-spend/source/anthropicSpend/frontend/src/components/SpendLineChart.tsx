import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { DailyBucket } from '../store/spendStore';

interface Props { data: DailyBucket[]; }

export function SpendLineChart({ data }: Props) {
  if (!data.length) return (
    <div className="h-64 flex items-center justify-center text-body-text/40 text-sm">No data for selected range</div>
  );
  const chartData = data.map(d => ({ date: d.date, spend: parseFloat(d.totalSpendUsd.toFixed(4)) }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E3E3E3" />
        <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={d => d.slice(5)} />
        <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${v}`} />
        <Tooltip formatter={(v) => [`$${typeof v === 'number' ? v.toFixed(4) : v}`, 'Spend']} />
        <Line type="monotone" dataKey="spend" stroke="#02519B" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
