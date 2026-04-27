import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Select, MenuItem,
  FormControl, InputLabel, CircularProgress, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  LinearProgress, Chip, Alert,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import DescriptionIcon from '@mui/icons-material/Description';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import DonutLargeIcon from '@mui/icons-material/DonutLarge';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
  fetchKpis,
  fetchCapexBySegment,
  fetchPipelineStatus,
  fetchBudgetUtilization,
  fetchRecentApprovals,
  type KpiSummary,
  type CapexBySegment,
  type PipelineStatus,
  type BudgetUtilization,
  type RecentApproval,
} from '../../api/analytics';

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

function formatCurrency(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toLocaleString()}`;
}

function formatFullCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}

const ACTION_COLORS: Record<string, 'success' | 'error' | 'warning' | 'info' | 'default'> = {
  APPROVED: 'success',
  REJECTED: 'error',
  RETURNED: 'warning',
  COMMENTED: 'info',
  ESCALATED: 'default',
};

function utilizationColor(pct: number): string {
  if (pct > 100) return '#EF4444';
  if (pct >= 80) return '#F59E0B';
  return '#10B981';
}

export default function AnalyticsDashboardPage() {
  const [fiscalYear, setFiscalYear] = useState(currentYear);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [kpis, setKpis] = useState<KpiSummary | null>(null);
  const [capex, setCapex] = useState<CapexBySegment[]>([]);
  const [pipeline, setPipeline] = useState<PipelineStatus[]>([]);
  const [budgetUtil, setBudgetUtil] = useState<BudgetUtilization[]>([]);
  const [recentApprovals, setRecentApprovals] = useState<RecentApproval[]>([]);

  useEffect(() => { document.title = 'Analytics — HELM'; }, []);

  const loadData = useCallback(async (fy: number) => {
    setLoading(true);
    try {
      const [k, c, p, b, r] = await Promise.all([
        fetchKpis(fy),
        fetchCapexBySegment(fy),
        fetchPipelineStatus(fy),
        fetchBudgetUtilization(fy),
        fetchRecentApprovals(10),
      ]);
      setKpis(k);
      setCapex(c);
      setPipeline(p);
      setBudgetUtil(b);
      setRecentApprovals(r);
      setError(null);
    } catch (err) {
      setError('Failed to load analytics data. Please try again.');
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(fiscalYear);
  }, [fiscalYear, loadData]);

  const handleYearChange = (e: SelectChangeEvent<number>) => {
    setFiscalYear(e.target.value as number);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  // ─── Chart Data ───

  const doughnutData = {
    labels: capex.map((c) => c.segment),
    datasets: [{
      data: capex.map((c) => c.total),
      backgroundColor: capex.map((c) => c.color),
      borderWidth: 2,
      borderColor: '#fff',
    }],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' as const, labels: { padding: 16 } },
      tooltip: {
        callbacks: {
          label: (ctx: { label?: string; raw?: unknown }) =>
            `${ctx.label}: ${formatCurrency(ctx.raw as number)}`,
        },
      },
    },
  };

  const barData = {
    labels: pipeline.map((p) => p.label),
    datasets: [{
      label: 'Count',
      data: pipeline.map((p) => p.count),
      backgroundColor: pipeline.map((p) => p.color),
      borderRadius: 4,
    }],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y' as const,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: { beginAtZero: true, ticks: { precision: 0 } },
    },
  };

  return (
    <Box>
      {/* Header */}
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>Dashboard</Typography>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Fiscal Year</InputLabel>
          <Select value={fiscalYear} label="Fiscal Year" onChange={handleYearChange}>
            {yearOptions.map((y) => (
              <MenuItem key={y} value={y}>{`FY ${y}`}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>{error}</Alert>}

      {/* KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5, textAlign: 'center' }}>
            <AttachMoneyIcon sx={{ fontSize: 36, color: '#10B981', mb: 0.5 }} />
            <Typography variant="body2" color="text.secondary">Total Approved CapEx</Typography>
            <Typography variant="h5" sx={{ fontWeight: 700 }} color="#10B981">
              {formatCurrency(kpis?.totalCapex ?? 0)}
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5, textAlign: 'center' }}>
            <DescriptionIcon sx={{ fontSize: 36, color: '#1976D2', mb: 0.5 }} />
            <Typography variant="body2" color="text.secondary">Active ARs</Typography>
            <Typography variant="h5" sx={{ fontWeight: 700 }} color="#1976D2">
              {kpis?.activeArs ?? 0}
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5, textAlign: 'center' }}>
            <HourglassEmptyIcon sx={{ fontSize: 36, color: '#F59E0B', mb: 0.5 }} />
            <Typography variant="body2" color="text.secondary">Pending Approval</Typography>
            <Typography variant="h5" sx={{ fontWeight: 700 }} color="#F59E0B">
              {formatCurrency(kpis?.pendingAmount ?? 0)}
            </Typography>
            <Chip label={`${kpis?.pendingCount ?? 0} ARs`} size="small" sx={{ mt: 0.5 }} />
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5, textAlign: 'center' }}>
            <DonutLargeIcon sx={{ fontSize: 36, color: '#7B1FA2', mb: 0.5 }} />
            <Typography variant="body2" color="text.secondary">Budget Utilization</Typography>
            <Box sx={{ position: 'relative', display: 'inline-flex', mt: 0.5 }}>
              <CircularProgress
                variant="determinate"
                value={Math.min(kpis?.budgetUtilization ?? 0, 100)}
                size={56}
                thickness={5}
                sx={{ color: utilizationColor(kpis?.budgetUtilization ?? 0) }}
              />
              <Box
                sx={{ position: 'absolute', top: 0, left: 0, bottom: 0, right: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {kpis?.budgetUtilization ?? 0}%
                </Typography>
              </Box>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Charts Row */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>CapEx by Segment</Typography>
            <Box sx={{ height: 300 }}>
              {capex.length > 0
                ? <Doughnut data={doughnutData} options={doughnutOptions} />
                : <Typography color="text.secondary" sx={{ textAlign: 'center', pt: 8 }}>No data</Typography>}
            </Box>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Pipeline Status</Typography>
            <Box sx={{ height: 300 }}>
              {pipeline.length > 0
                ? <Bar data={barData} options={barOptions} />
                : <Typography color="text.secondary" sx={{ textAlign: 'center', pt: 8 }}>No data</Typography>}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Budget Utilization Table */}
      <Paper sx={{ p: 2.5, mb: 3 }} >
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Budget Utilization by Segment</Typography>
        <TableContainer>
          <Table size="small" aria-label="Budget utilization by organization">
            <TableHead>
              <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
                <TableCell>Organization</TableCell>
                <TableCell align="right">Budgeted</TableCell>
                <TableCell align="right">Spent</TableCell>
                <TableCell align="right">Approved</TableCell>
                <TableCell sx={{ minWidth: 180 }}>Utilization %</TableCell>
                <TableCell align="right"># ARs</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {budgetUtil.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">No budget data for this fiscal year</TableCell>
                </TableRow>
              ) : budgetUtil.map((row) => (
                <TableRow key={row.segment}>
                  <TableCell>
                    <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
                      <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: row.color, flexShrink: 0 }} />
                      <Typography variant="body2">{row.segment}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatFullCurrency(row.budgeted)}</TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatFullCurrency(row.spent)}</TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatFullCurrency(row.approved)}</TableCell>
                  <TableCell>
                    <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
                      <LinearProgress
                        variant="determinate"
                        value={Math.min(row.utilization, 100)}
                        sx={{
                          flex: 1, height: 8, borderRadius: 4,
                          bgcolor: '#E5E7EB',
                          '& .MuiLinearProgress-bar': { bgcolor: utilizationColor(row.utilization), borderRadius: 4 },
                        }}
                      />
                      <Typography variant="body2" sx={{ fontWeight: 600, minWidth: 45, textAlign: 'right' }}>
                        {row.utilization}%
                      </Typography>
                    </Stack>
                  </TableCell>
                  <TableCell align="right">{row.count}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Recent Approvals */}
      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Recent Approvals</Typography>
        <TableContainer>
          <Table size="small" aria-label="Recent approval actions">
            <TableHead>
              <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
                <TableCell>Investment</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Actor</TableCell>
                <TableCell>Date</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {recentApprovals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center">No recent approval actions</TableCell>
                </TableRow>
              ) : recentApprovals.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{a.arNumber}</Typography>
                    <Typography variant="caption" color="text.secondary">{a.title}</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={a.action}
                      size="small"
                      color={ACTION_COLORS[a.action] ?? 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>{a.actorName}</TableCell>
                  <TableCell>{new Date(a.date).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
