import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
  type TooltipProps,
} from 'recharts';
import type { TimeEntryStatus } from '../../types';

interface TrendDataPoint {
  weekStart: string;
  totalHours: number;
  status?: TimeEntryStatus;
}

interface WeeklyTrendChartProps {
  data: TrendDataPoint[];
}

function formatWeekLabel(dateStr: string): string {
  const d = new Date(dateStr);
  // Calculate ISO week number
  const tempD = new Date(d);
  tempD.setHours(0, 0, 0, 0);
  tempD.setDate(tempD.getDate() + 3 - ((tempD.getDay() + 6) % 7));
  const week1 = new Date(tempD.getFullYear(), 0, 4);
  const weekNum = 1 + Math.round(((tempD.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
  return `Wk ${weekNum}`;
}

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const hours = payload[0]!.value as number;
  return (
    <Paper elevation={3} sx={{ px: 1.5, py: 1 }}>
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        Week of {new Date(label as string).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
      </Typography>
      <Typography
        variant="body2"
        sx={{ color: hours >= 45 ? 'error.main' : 'text.primary' }}
      >
        {hours.toFixed(1)} hours
      </Typography>
    </Paper>
  );
}

export function WeeklyTrendChart({ data }: WeeklyTrendChartProps) {
  return (
    <Paper
      elevation={1}
      sx={{
        borderRadius: 3,
        overflow: 'hidden',
        backgroundColor: 'background.card',
        height: '100%',
      }}
    >
      <Box sx={{ height: 4, bgcolor: 'primary.main' }} />
      <Box sx={{ p: 2.5 }}>
        <Typography variant="h3" sx={{ mb: 2 }}>
          Monthly Trend
        </Typography>

        <ResponsiveContainer width="100%" height={220}>
          <BarChart
            data={data}
            margin={{ top: 20, right: 10, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="weekStart"
              tickFormatter={formatWeekLabel}
              tick={{ fontSize: 12 }}
            />
            <YAxis
              domain={[0, (max: number) => Math.max(50, Math.ceil(max / 5) * 5 + 5)]}
              tickFormatter={(v: number) => `${v}h`}
              tick={{ fontSize: 12 }}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              y={45}
              stroke="#F44336"
              strokeDasharray="6 4"
              label={{ value: '45h limit', position: 'insideTopRight', fontSize: 11, fill: '#F44336' }}
            />
            <Bar dataKey="totalHours" radius={[4, 4, 0, 0]} maxBarSize={40}>
              {data.map((entry, index) => (
                <Cell
                  key={index}
                  fill={entry.totalHours >= 45 ? '#F44336' : '#02519B'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
}
