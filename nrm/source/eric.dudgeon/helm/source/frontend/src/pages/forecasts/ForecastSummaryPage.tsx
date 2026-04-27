import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Select, MenuItem,
  FormControl, InputLabel, CircularProgress, Stack, Button, Chip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import BalanceIcon from '@mui/icons-material/Balance';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { getForecastSummary, getForecasts, type ForecastSummary, type ForecastListItem } from '../../api/forecasts';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Title, Tooltip, Legend);

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth(); // 0-based
const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

const formatCurrency = (val: number) =>
  `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

interface KpiCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
}

function KpiCard({ title, value, icon, color, subtitle }: KpiCardProps) {
  return (
    <Paper sx={{ p: 2.5, height: '100%' }}>
      <Stack direction="row" sx={{ alignItems: 'flex-start' }} spacing={2}>
        <Box sx={{
          bgcolor: `${color}15`, borderRadius: 2, p: 1.5,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {icon}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary" noWrap>{title}</Typography>
          <Typography variant="h4" sx={{ fontWeight: 700 }} noWrap>{formatCurrency(value)}</Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">{subtitle}</Typography>
          )}
        </Box>
      </Stack>
    </Paper>
  );
}

function VarianceChip({ budgeted, actual }: { budgeted: number; actual: number }) {
  if (budgeted === 0) return <Typography variant="body2" color="text.secondary">—</Typography>;
  const pct = ((actual / budgeted) * 100).toFixed(1);
  const over = actual > budgeted;
  return (
    <Stack direction="row" sx={{ alignItems: 'center' }} spacing={0.5}>
      {over
        ? <TrendingUpIcon sx={{ fontSize: 16, color: 'error.main' }} />
        : <TrendingDownIcon sx={{ fontSize: 16, color: 'success.main' }} />
      }
      <Typography variant="body2" color={over ? 'error.main' : 'success.main'} sx={{ fontWeight: 600 }}>
        {pct}%
      </Typography>
    </Stack>
  );
}

export default function ForecastSummaryPage() {
  const navigate = useNavigate();
  const [fiscalYear, setFiscalYear] = useState(currentYear);
  const [data, setData] = useState<ForecastSummary | null>(null);
  const [forecasts, setForecasts] = useState<ForecastListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { document.title = 'Forecasts — HELM'; }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [result, forecastList] = await Promise.all([
        getForecastSummary(fiscalYear),
        getForecasts(fiscalYear),
      ]);
      setData(result);
      setForecasts(forecastList);
    } catch (err: any) {
      setError(err.message || 'Failed to load forecast summary');
    } finally {
      setLoading(false);
    }
  }, [fiscalYear]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Determine which months have elapsed for the selected fiscal year
  const elapsedMonths = fiscalYear < currentYear
    ? 12
    : fiscalYear === currentYear
      ? currentMonth + 1
      : 0;

  // Monthly trend chart — Forecast vs Budget vs Actual
  const monthlyChartData = data ? {
    labels: data.monthly.map(m => m.monthName.slice(0, 3)),
    datasets: [
      {
        label: 'Budget',
        data: data.monthly.map(m => m.budget),
        borderColor: '#9CA3AF',
        backgroundColor: 'transparent',
        borderWidth: 2,
        pointRadius: 3,
        tension: 0.3,
      },
      {
        label: 'Forecast',
        data: data.monthly.map(m => m.forecast),
        borderColor: '#3B82F6',
        backgroundColor: 'transparent',
        borderDash: [6, 3],
        borderWidth: 2,
        pointRadius: 3,
        tension: 0.3,
      },
      {
        label: 'Actual',
        data: data.monthly.map((m, i) => i < elapsedMonths ? m.actual : null),
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        borderWidth: 2,
        pointRadius: 4,
        tension: 0.3,
      },
    ],
  } : null;

  const monthlyChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' as const },
      tooltip: {
        callbacks: {
          label: (ctx: any) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y ?? 0)}`,
        },
      },
    },
    scales: {
      y: {
        ticks: {
          callback: (val: any) => `$${(val / 1000).toFixed(0)}K`,
        },
      },
    },
  };

  // Cumulative chart
  const cumulativeChartData = data ? {
    labels: data.monthly.map(m => m.monthName.slice(0, 3)),
    datasets: [
      {
        label: 'Cumulative Forecast',
        data: data.monthly.map(m => m.cumForecast),
        borderColor: '#3B82F6',
        backgroundColor: 'transparent',
        borderDash: [6, 3],
        borderWidth: 2,
        pointRadius: 3,
        tension: 0.3,
      },
      {
        label: 'Cumulative Actual',
        data: data.monthly.map((m, i) => i < elapsedMonths ? m.cumActual : null),
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        borderWidth: 2,
        pointRadius: 4,
        tension: 0.3,
      },
    ],
  } : null;

  const cumulativeChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' as const },
      tooltip: {
        callbacks: {
          label: (ctx: any) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y ?? 0)}`,
        },
      },
    },
    scales: {
      y: {
        ticks: {
          callback: (val: any) => `$${(val / 1000).toFixed(0)}K`,
        },
      },
    },
  };

  const variance = data ? data.totals.forecast - data.totals.actual : 0;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Forecast Summary</Typography>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/forecasts/new')}>
          New Forecast
        </Button>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Fiscal Year</InputLabel>
          <Select
            value={fiscalYear}
            label="Fiscal Year"
            onChange={(e) => setFiscalYear(Number(e.target.value))}
          >
            {yearOptions.map(y => (
              <MenuItem key={y} value={y}>{y}</MenuItem>
            ))}
          </Select>
        </FormControl>
        </Stack>
      </Box>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography color="error">{error}</Typography>
        </Paper>
      )}

      {data && !loading && (
        <>
          {/* KPI Cards */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <KpiCard
                title="Total Budgeted"
                value={data.totals.budgeted}
                icon={<AccountBalanceIcon sx={{ color: '#02519B', fontSize: 28 }} />}
                color="#02519B"
                subtitle={`${data.totals.count} investments`}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <KpiCard
                title="Total Forecast"
                value={data.totals.forecast}
                icon={<AssessmentIcon sx={{ color: '#3B82F6', fontSize: 28 }} />}
                color="#3B82F6"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <KpiCard
                title="Total Actual"
                value={data.totals.actual}
                icon={<ReceiptLongIcon sx={{ color: '#10B981', fontSize: 28 }} />}
                color="#10B981"
                subtitle={data.totals.forecast > 0
                  ? `${((data.totals.actual / data.totals.forecast) * 100).toFixed(1)}% of forecast`
                  : undefined}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <KpiCard
                title="Variance"
                value={variance}
                icon={<BalanceIcon sx={{ color: variance >= 0 ? '#10B981' : '#EF4444', fontSize: 28 }} />}
                color={variance >= 0 ? '#10B981' : '#EF4444'}
                subtitle={variance >= 0 ? 'Under forecast' : 'Over forecast'}
              />
            </Grid>
          </Grid>

          {/* Charts Row */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Paper sx={{ p: 2, height: 400 }}>
                <Typography variant="h6" sx={{ mb: 1 }}>Monthly Forecast vs Budget vs Actual</Typography>
                {monthlyChartData && <Line data={monthlyChartData} options={monthlyChartOptions} />}
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, md: 5 }}>
              <Paper sx={{ p: 2, height: 400 }}>
                <Typography variant="h6" sx={{ mb: 1 }}>Cumulative Forecast vs Actual</Typography>
                {cumulativeChartData && <Line data={cumulativeChartData} options={cumulativeChartOptions} />}
              </Paper>
            </Grid>
          </Grid>

          {/* Segment Breakdown Table */}
          <Paper>
            <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
              <Typography variant="h6">Organization Breakdown</Typography>
            </Box>
            <TableContainer>
              <Table size="small" aria-label="Forecast by organization">
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
                    <TableCell>Organization</TableCell>
                    <TableCell align="right">Budgeted</TableCell>
                    <TableCell align="right">Forecast</TableCell>
                    <TableCell align="right">Actual</TableCell>
                    <TableCell align="right">Variance</TableCell>
                    <TableCell align="right"># ARs</TableCell>
                    <TableCell align="right">Utilization</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.segments.map(seg => (
                    <TableRow key={seg.segmentId} hover>
                      <TableCell>{seg.segmentName}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.budgeted)}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.forecast)}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.actual)}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.forecast - seg.actual)}</TableCell>
                      <TableCell align="right">{seg.count}</TableCell>
                      <TableCell align="right">
                        <VarianceChip budgeted={seg.forecast} actual={seg.actual} />
                      </TableCell>
                    </TableRow>
                  ))}
                  {/* Totals row */}
                  <TableRow sx={{ '& td': { fontWeight: 700, borderTop: 2, borderColor: 'divider' } }}>
                    <TableCell>Total</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(data.totals.budgeted)}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(data.totals.forecast)}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(data.totals.actual)}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(variance)}</TableCell>
                    <TableCell align="right">{data.totals.count}</TableCell>
                    <TableCell align="right">
                      <VarianceChip budgeted={data.totals.forecast} actual={data.totals.actual} />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Forecast Records */}
          {forecasts.length > 0 && (
            <Paper sx={{ mt: 3 }}>
              <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                <Typography variant="h6">Forecasts</Typography>
              </Box>
              <TableContainer>
                <Table size="small" aria-label="Forecast versions">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
                      <TableCell>Name</TableCell>
                      <TableCell>Segment</TableCell>
                      <TableCell align="center">Version</TableCell>
                      <TableCell align="center">Status</TableCell>
                      <TableCell align="right">Entries</TableCell>
                      <TableCell align="center">Locked</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {forecasts.map(fc => (
                      <TableRow
                        key={fc.id}
                        hover
                        sx={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/forecasts/${fc.id}`)}
                      >
                        <TableCell sx={{ fontWeight: 500 }}>{fc.name}</TableCell>
                        <TableCell>{fc.segment?.name ?? '—'}</TableCell>
                        <TableCell align="center">v{fc.version}</TableCell>
                        <TableCell align="center">
                          <Chip
                            label={fc.isActive ? 'Active' : 'Inactive'}
                            size="small"
                            color={fc.isActive ? 'success' : 'default'}
                          />
                        </TableCell>
                        <TableCell align="right">{fc._count?.entries ?? 0}</TableCell>
                        <TableCell align="center">
                          {fc.lockedThroughMonth > 0 ? `Through ${fc.lockedThroughMonth}` : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}
        </>
      )}
    </Box>
  );
}
