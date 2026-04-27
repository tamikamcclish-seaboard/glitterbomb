import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

interface BreakdownItem {
  name: string;
  hours: number;
  percentage: number;
  isProject?: boolean;
}

interface MonthlyTrendItem {
  weekStart: string;
  totalHours: number;
}

interface HoursBreakdownChartProps {
  data: BreakdownItem[];
  monthlyData?: MonthlyTrendItem[];
  title: string;
}

// Cycle through colors matching prototype: blue, orange, green, purple, teal
const BAR_COLORS = [
  'linear-gradient(90deg, #02519B, #0369c7)',   // blue
  'linear-gradient(90deg, #F0682E, #ff8a50)',   // orange
  'linear-gradient(90deg, #4CAF50, #66BB6A)',   // green
  'linear-gradient(90deg, #7B1FA2, #AB47BC)',   // purple
  'linear-gradient(90deg, #00796B, #26A69A)',   // teal
];

const toggleBtnBase = {
  py: '7px',
  px: 2,
  fontSize: 12,
  fontWeight: 600,
  minWidth: 0,
  borderRadius: 0,
  textTransform: 'none' as const,
  lineHeight: 1,
};

function formatWeekLabel(dateStr: string): string {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  const tempD = new Date(d);
  tempD.setDate(tempD.getDate() + 3 - ((tempD.getDay() + 6) % 7));
  const week1 = new Date(tempD.getFullYear(), 0, 4);
  const weekNum = 1 + Math.round(((tempD.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
  return `Wk ${weekNum}`;
}

export function HoursBreakdownChart({ data, monthlyData, title }: HoursBreakdownChartProps) {
  const [view, setView] = useState<'weekly' | 'monthly'>('weekly');

  const displayBars = useMemo(() => {
    if (view === 'monthly' && monthlyData && monthlyData.length > 0) {
      const total = monthlyData.reduce((s, w) => s + w.totalHours, 0);
      return monthlyData.map((w) => ({
        name: formatWeekLabel(w.weekStart),
        hours: w.totalHours,
        percentage: total > 0 ? (w.totalHours / total) * 100 : 0,
      }));
    }
    return data;
  }, [view, data, monthlyData]);

  const maxHours = Math.max(...displayBars.map((d) => d.hours), 1);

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
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h3" sx={{ mb: 0 }}>
            {title}
          </Typography>
          <Box
            sx={{
              display: 'inline-flex',
              border: '1.5px solid',
              borderColor: 'divider',
              borderRadius: '8px',
              overflow: 'hidden',
            }}
          >
            <Button
              size="small"
              onClick={() => setView('weekly')}
              sx={{
                ...toggleBtnBase,
                bgcolor: view === 'weekly' ? 'primary.main' : '#fff',
                color: view === 'weekly' ? '#fff' : '#888',
                '&:hover': {
                  bgcolor: view === 'weekly' ? 'primary.main' : 'background.card',
                },
              }}
            >
              Weekly
            </Button>
            <Button
              size="small"
              onClick={() => setView('monthly')}
              sx={{
                ...toggleBtnBase,
                bgcolor: view === 'monthly' ? 'primary.main' : '#fff',
                color: view === 'monthly' ? '#fff' : '#888',
                '&:hover': {
                  bgcolor: view === 'monthly' ? 'primary.main' : 'background.card',
                },
              }}
            >
              Monthly
            </Button>
          </Box>
        </Box>

      {displayBars.length === 0 ? (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: 200,
            color: 'text.secondary',
            opacity: 0.5,
          }}
        >
          <Typography variant="body2">No data for this week</Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {displayBars.map((item, index) => {
            const widthPct = Math.max((item.hours / maxHours) * 100, 8);
            const bg = BAR_COLORS[index % BAR_COLORS.length];
            return (
              <Box key={item.name} sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Typography
                  sx={{
                    width: 100,
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#666',
                    textAlign: 'right',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    flexShrink: 0,
                  }}
                >
                  {item.name}
                </Typography>
                <Box
                  sx={{
                    flex: 1,
                    height: 24,
                    bgcolor: '#eef2f7',
                    borderRadius: '6px',
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  <Box
                    sx={{
                      height: '100%',
                      width: `${widthPct}%`,
                      background: bg,
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      pl: 1,
                      minWidth: 30,
                      transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: '#fff',
                        lineHeight: 1,
                      }}
                    >
                      {item.hours}h
                    </Typography>
                  </Box>
                </Box>
              </Box>
            );
          })}
        </Box>
      )}
      </Box>
    </Paper>
  );
}
