import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Chip, Paper, Grid, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TextField, CircularProgress,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import LockIcon from '@mui/icons-material/Lock';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CategoryIcon from '@mui/icons-material/Category';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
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
import { getForecast, updateForecastEntries, type ForecastDetail, type ForecastEntryUpdate } from '../../api/forecasts';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Title, Tooltip, Legend);

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const formatCurrency = (val: number | null | undefined) =>
  val != null ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 0 })}` : '—';

function KpiCard({ label, value, icon, color }: {
  label: string; value: string; icon: React.ReactNode; color: string;
}) {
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
          <Typography variant="body2" color="text.secondary" noWrap>{label}</Typography>
          <Typography variant="h5" sx={{ fontWeight: 700, fontFamily: 'monospace' }} noWrap>{value}</Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

interface MonthEntry {
  month: number;
  forecast: number;
  actual: number;
}

function buildMonthlyGrid(forecast: ForecastDetail): MonthEntry[] {
  const grid: MonthEntry[] = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    forecast: 0,
    actual: 0,
  }));

  for (const entry of forecast.entries) {
    if (entry.month >= 1 && entry.month <= 12) {
      grid[entry.month - 1].forecast += entry.forecastAmount ?? 0;
      grid[entry.month - 1].actual += entry.actualAmount ?? 0;
    }
  }

  return grid;
}

export default function ForecastDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [forecast, setForecast] = useState<ForecastDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingEntries, setEditingEntries] = useState<MonthEntry[] | null>(null);

  const loadForecast = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getForecast(Number(id));
      setForecast(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load forecast');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadForecast(); }, [loadForecast]);

  useEffect(() => {
    if (forecast) document.title = `${forecast.name} — HELM`;
  }, [forecast]);

  const monthlyGrid = forecast ? buildMonthlyGrid(forecast) : [];
  const totalForecast = monthlyGrid.reduce((s, m) => s + m.forecast, 0);
  const totalActual = monthlyGrid.reduce((s, m) => s + m.actual, 0);

  // Inline editing
  const startEditing = () => setEditingEntries(monthlyGrid.map(m => ({ ...m })));
  const cancelEditing = () => setEditingEntries(null);

  const handleEntryChange = (month: number, field: 'forecast' | 'actual', value: string) => {
    if (!editingEntries) return;
    setEditingEntries(prev =>
      prev!.map(e => e.month === month ? { ...e, [field]: Number(value) || 0 } : e)
    );
  };

  const saveEntries = async () => {
    if (!editingEntries || !forecast) return;
    setSaving(true);
    try {
      const entries: ForecastEntryUpdate[] = editingEntries.map(e => ({
        month: e.month,
        year: forecast.fiscalYear,
        forecastAmount: e.forecast,
        actualAmount: e.actual,
      }));
      await updateForecastEntries(forecast.id, entries);
      setEditingEntries(null);
      await loadForecast();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save entries');
    } finally {
      setSaving(false);
    }
  };

  // Chart data
  const chartData = {
    labels: MONTH_NAMES,
    datasets: [
      {
        label: 'Forecast',
        data: monthlyGrid.map(m => m.forecast),
        borderColor: '#3B82F6',
        backgroundColor: 'transparent',
        borderDash: [6, 3],
        borderWidth: 2,
        pointRadius: 3,
        tension: 0.3,
      },
      {
        label: 'Actual',
        data: monthlyGrid.map(m => m.actual),
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        borderWidth: 2,
        pointRadius: 4,
        tension: 0.3,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' as const },
      tooltip: {
        callbacks: {
          label: (ctx: { dataset: { label?: string }; parsed: { y: number | null } }) =>
            `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
        },
      },
    },
    scales: {
      y: {
        ticks: {
          callback: (val: string | number) => `$${(Number(val) / 1000).toFixed(0)}K`,
        },
      },
    },
  };

  // Group entries by investment
  const investmentGroups = forecast
    ? forecast.entries
        .filter(e => e.investmentId && e.investment)
        .reduce<Record<number, { investment: { id: number; arNumber: string; title: string }; entries: typeof forecast.entries }>>((acc, e) => {
          const key = e.investmentId!;
          if (!acc[key]) acc[key] = { investment: e.investment!, entries: [] };
          acc[key].entries.push(e);
          return acc;
        }, {})
    : {};

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !forecast) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="error">{error || 'Forecast not found'}</Typography>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/forecasts')} sx={{ mt: 2 }}>
          Back to Forecasts
        </Button>
      </Paper>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box>
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/forecasts')} sx={{ mb: 1 }}>
            Back to Forecasts
          </Button>
          <Typography variant="h4">{forecast.name}</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: 'center' }}>
            <Chip label={`FY ${forecast.fiscalYear}`} size="small" />
            <Chip label={forecast.segment.name} size="small" variant="outlined" />
            <Chip label={`v${forecast.version}`} size="small" color="info" />
            <Chip
              label={forecast.isActive ? 'Active' : 'Inactive'}
              size="small"
              color={forecast.isActive ? 'success' : 'default'}
            />
            {forecast.lockedThroughMonth > 0 && (
              <Chip
                icon={<LockIcon />}
                label={`Locked through ${MONTH_NAMES[forecast.lockedThroughMonth - 1]}`}
                size="small"
                color="warning"
              />
            )}
          </Stack>
        </Box>
        <Button
          variant="contained"
          startIcon={<EditIcon />}
          onClick={() => navigate(`/forecasts/${forecast.id}/edit`)}
        >
          Edit
        </Button>
      </Box>

      {/* KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            label="Total Forecast"
            value={formatCurrency(totalForecast) ?? '—'}
            icon={<AssessmentIcon sx={{ color: '#3B82F6', fontSize: 28 }} />}
            color="#3B82F6"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            label="Total Actual"
            value={formatCurrency(totalActual) ?? '—'}
            icon={<ReceiptLongIcon sx={{ color: '#10B981', fontSize: 28 }} />}
            color="#10B981"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            label="Variance"
            value={formatCurrency(totalForecast - totalActual) ?? '—'}
            icon={<CategoryIcon sx={{ color: totalForecast - totalActual >= 0 ? '#10B981' : '#EF4444', fontSize: 28 }} />}
            color={totalForecast - totalActual >= 0 ? '#10B981' : '#EF4444'}
          />
        </Grid>
      </Grid>

      {/* Monthly Chart */}
      <Paper sx={{ p: 2, mb: 3, height: 350 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>Monthly Forecast vs Actual</Typography>
        <Box sx={{ height: 280 }}>
          <Line data={chartData} options={chartOptions} />
        </Box>
      </Paper>

      {/* Monthly Grid */}
      <Paper sx={{ mb: 3 }}>
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">Monthly Entries</Typography>
          {!editingEntries ? (
            <Button size="small" onClick={startEditing}>Edit Entries</Button>
          ) : (
            <Stack direction="row" spacing={1}>
              <Button size="small" onClick={cancelEditing}>Cancel</Button>
              <Button size="small" variant="contained" onClick={saveEntries} disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </Button>
            </Stack>
          )}
        </Box>
        <TableContainer>
          <Table size="small" aria-label="Monthly forecast vs actual">
            <TableHead>
              <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
                <TableCell>Month</TableCell>
                <TableCell align="right">Forecast</TableCell>
                <TableCell align="right">Actual</TableCell>
                <TableCell align="right">Variance</TableCell>
                <TableCell align="right">Cum. Forecast</TableCell>
                <TableCell align="right">Cum. Actual</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(() => {
                let cumForecast = 0;
                let cumActual = 0;
                const rows = (editingEntries || monthlyGrid).map((entry) => {
                  const isLocked = entry.month <= forecast.lockedThroughMonth;
                  const fc = editingEntries ? entry.forecast : monthlyGrid[entry.month - 1].forecast;
                  const ac = editingEntries ? entry.actual : monthlyGrid[entry.month - 1].actual;
                  cumForecast += fc;
                  cumActual += ac;
                  return (
                    <TableRow key={entry.month} sx={isLocked ? { bgcolor: 'action.hover' } : undefined}>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                          {isLocked && <LockIcon sx={{ fontSize: 14, color: 'text.disabled' }} />}
                          <CalendarMonthIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                          <span>{MONTH_NAMES[entry.month - 1]}</span>
                        </Stack>
                      </TableCell>
                      <TableCell align="right">
                        {editingEntries && !isLocked ? (
                          <TextField
                            type="number"
                            size="small"
                            value={entry.forecast || ''}
                            onChange={(e) => handleEntryChange(entry.month, 'forecast', e.target.value)}
                            sx={{ width: 120 }}
                            slotProps={{ input: { sx: { textAlign: 'right' } } }}
                          />
                        ) : (
                          <Typography component="span" sx={{ fontFamily: 'monospace' }}>{formatCurrency(fc)}</Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        {editingEntries && !isLocked ? (
                          <TextField
                            type="number"
                            size="small"
                            value={entry.actual || ''}
                            onChange={(e) => handleEntryChange(entry.month, 'actual', e.target.value)}
                            sx={{ width: 120 }}
                            slotProps={{ input: { sx: { textAlign: 'right' } } }}
                          />
                        ) : (
                          <Typography component="span" sx={{ fontFamily: 'monospace' }}>{formatCurrency(ac)}</Typography>
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ color: fc - ac >= 0 ? 'success.main' : 'error.main', fontFamily: 'monospace' }}>
                        {formatCurrency(fc - ac)}
                      </TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(cumForecast)}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(cumActual)}</TableCell>
                    </TableRow>
                  );
                });
                return rows;
              })()}
              {/* Totals */}
              <TableRow sx={{ '& td': { fontWeight: 700, borderTop: 2, borderColor: 'divider' } }}>
                <TableCell>Total</TableCell>
                <TableCell align="right">
                  {formatCurrency((editingEntries || monthlyGrid).reduce((s, m) => s + m.forecast, 0))}
                </TableCell>
                <TableCell align="right">
                  {formatCurrency((editingEntries || monthlyGrid).reduce((s, m) => s + m.actual, 0))}
                </TableCell>
                <TableCell align="right">
                  {formatCurrency(
                    (editingEntries || monthlyGrid).reduce((s, m) => s + m.forecast, 0) -
                    (editingEntries || monthlyGrid).reduce((s, m) => s + m.actual, 0)
                  )}
                </TableCell>
                <TableCell align="right" />
                <TableCell align="right" />
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Entries by Investment */}
      {Object.keys(investmentGroups).length > 0 && (
        <Paper>
          <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="h5">Entries by Investment</Typography>
          </Box>
          <TableContainer>
            <Table size="small" aria-label="Forecast entries by investment">
              <TableHead>
                <TableRow>
                  <TableCell>AR #</TableCell>
                  <TableCell>Title</TableCell>
                  <TableCell>Month</TableCell>
                  <TableCell align="right">Forecast</TableCell>
                  <TableCell align="right">Actual</TableCell>
                  <TableCell>Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {Object.values(investmentGroups).map(group => (
                  group.entries.map((entry, idx) => (
                    <TableRow key={entry.id}>
                      {idx === 0 && (
                        <>
                          <TableCell rowSpan={group.entries.length}>{group.investment.arNumber}</TableCell>
                          <TableCell rowSpan={group.entries.length}>{group.investment.title}</TableCell>
                        </>
                      )}
                      <TableCell>{MONTH_NAMES[entry.month - 1] ?? entry.month}</TableCell>
                      <TableCell align="right">{formatCurrency(entry.forecastAmount)}</TableCell>
                      <TableCell align="right">{formatCurrency(entry.actualAmount)}</TableCell>
                      <TableCell>{entry.notes ?? ''}</TableCell>
                    </TableRow>
                  ))
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
}
