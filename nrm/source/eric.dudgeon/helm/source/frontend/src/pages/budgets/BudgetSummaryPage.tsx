import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Select, MenuItem,
  FormControl, InputLabel, CircularProgress, Stack, Button,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AssessmentIcon from '@mui/icons-material/Assessment';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { getBudgetSummary, type BudgetOverview } from '../../api/budgets';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

const formatCurrency = (val: number) =>
  `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

const formatCategory = (cat: string) =>
  cat.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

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

export default function BudgetSummaryPage() {
  const navigate = useNavigate();
  const [fiscalYear, setFiscalYear] = useState(currentYear);
  const [data, setData] = useState<BudgetOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { document.title = 'Budgets — HELM'; }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getBudgetSummary(fiscalYear);
      setData(result);
    } catch (err: any) {
      setError(err.message || 'Failed to load budget summary');
    } finally {
      setLoading(false);
    }
  }, [fiscalYear]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const chartData = data ? {
    labels: data.segments.map(s => s.segmentName),
    datasets: [
      {
        label: 'Budgeted',
        data: data.segments.map(s => s.budgeted),
        backgroundColor: '#02519B',
      },
      {
        label: 'Actual',
        data: data.segments.map(s => s.actual),
        backgroundColor: '#10B981',
      },
    ],
  } : null;

  const chartOptions = {
    indexAxis: 'y' as const,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' as const },
      tooltip: {
        callbacks: {
          label: (ctx: any) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.x)}`,
        },
      },
    },
    scales: {
      x: {
        ticks: {
          callback: (val: any) => `$${(val / 1000).toFixed(0)}K`,
        },
      },
    },
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Budget Summary</Typography>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/budgets/new')}>
            New Budget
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
                title="Total Approved"
                value={data.totals.approved}
                icon={<CheckCircleIcon sx={{ color: '#10B981', fontSize: 28 }} />}
                color="#10B981"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <KpiCard
                title="Total Spent"
                value={data.totals.actual}
                icon={<ReceiptLongIcon sx={{ color: '#F59E0B', fontSize: 28 }} />}
                color="#F59E0B"
                subtitle={data.totals.budgeted > 0
                  ? `${((data.totals.actual / data.totals.budgeted) * 100).toFixed(1)}% utilized`
                  : undefined}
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
          </Grid>

          {/* Segment Breakdown Table */}
          <Paper sx={{ mb: 3 }}>
            <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
              <Typography variant="h6">Organization Breakdown</Typography>
            </Box>
            <TableContainer>
              <Table size="small" aria-label="Budget by organization">
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
                    <TableCell>Organization</TableCell>
                    <TableCell align="right">Budgeted</TableCell>
                    <TableCell align="right">Approved</TableCell>
                    <TableCell align="right">Actual</TableCell>
                    <TableCell align="right">Forecast</TableCell>
                    <TableCell align="right"># ARs</TableCell>
                    <TableCell align="right">Utilization</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.segments.map(seg => (
                    <TableRow key={seg.segmentId} hover>
                      <TableCell>{seg.segmentName}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.budgeted)}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.approved)}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.actual)}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.forecast)}</TableCell>
                      <TableCell align="right">{seg.count}</TableCell>
                      <TableCell align="right">
                        <VarianceChip budgeted={seg.budgeted} actual={seg.actual} />
                      </TableCell>
                    </TableRow>
                  ))}
                  {/* Totals row */}
                  <TableRow sx={{ '& td': { fontWeight: 700, borderTop: 2, borderColor: 'divider' } }}>
                    <TableCell>Total</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(data.totals.budgeted)}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(data.totals.approved)}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(data.totals.actual)}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(data.totals.forecast)}</TableCell>
                    <TableCell align="right">{data.totals.count}</TableCell>
                    <TableCell align="right">
                      <VarianceChip budgeted={data.totals.budgeted} actual={data.totals.actual} />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Bottom row: Chart + Category Table */}
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Paper sx={{ p: 2, height: 400 }}>
                <Typography variant="h6" sx={{ mb: 1 }}>Budget vs Actual by Organization</Typography>
                {chartData && <Bar data={chartData} options={chartOptions} />}
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, md: 5 }}>
              <Paper>
                <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                  <Typography variant="h6">Category Breakdown</Typography>
                </Box>
                <TableContainer>
                  <Table size="small" aria-label="Budget by category">
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
                        <TableCell>Category</TableCell>
                        <TableCell align="right">Budgeted</TableCell>
                        <TableCell align="right">Approved</TableCell>
                        <TableCell align="right">Actual</TableCell>
                        <TableCell align="right"># ARs</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {data.categories.map(cat => (
                        <TableRow key={cat.category} hover>
                          <TableCell>{formatCategory(cat.category)}</TableCell>
                          <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(cat.budgeted)}</TableCell>
                          <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(cat.approved)}</TableCell>
                          <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(cat.actual)}</TableCell>
                          <TableCell align="right">{cat.count}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
}
