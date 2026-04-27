import { useEffect, useState } from 'react';
import {
  Typography, Box, Tabs, Tab, Alert, CircularProgress, Button, Grid,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, TextField, MenuItem
} from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import MetricCard from '../components/shared/MetricCard';
import { reportApi } from '../api/reportApi';
import type { OperationalReport, FinancialReport, Metrics } from '../types/models';

export default function ReportsPage() {
  const [tab, setTab] = useState(0);
  const [operational, setOperational] = useState<OperationalReport | null>(null);
  const [financial, setFinancial] = useState<FinancialReport | null>(null);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [period, setPeriod] = useState('30');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = { days: period };
    Promise.all([
      reportApi.operational(params),
      reportApi.financial(params),
      reportApi.metrics()
    ])
      .then(([op, fin, met]) => {
        setOperational(op.data);
        setFinancial(fin.data);
        setMetrics(met.data);
      })
      .catch(() => setError('Failed to load reports'))
      .finally(() => setLoading(false));
  }, [period]);

  const handleExport = async (format: string) => {
    try {
      const response = await reportApi.exportReport('operational', 'csv', { days: period });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `report.${format}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {}
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h1">Reports</Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField select label="Period" value={period} onChange={e => setPeriod(e.target.value)} size="small" sx={{ minWidth: 120 }}>
            <MenuItem value="7">7 days</MenuItem>
            <MenuItem value="30">30 days</MenuItem>
            <MenuItem value="90">90 days</MenuItem>
            <MenuItem value="365">1 year</MenuItem>
          </TextField>
          <Button variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => handleExport('csv')}>Export CSV</Button>
        </Box>
      </Box>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Metrics" />
        <Tab label="Operational" />
        <Tab label="Financial" />
      </Tabs>

      {tab === 0 && metrics && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><MetricCard title="Events This Period" value={metrics.eventsPerMonth} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><MetricCard title="Claim Rate" value={`${metrics.claimRatePercent?.toFixed(1)}%`} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><MetricCard title="Avg Cost/Event" value={`$${metrics.costPerEvent?.toFixed(0)}`} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><MetricCard title="Budget Utilization" value={`${metrics.budgetUtilizationPercent?.toFixed(1)}%`} /></Grid>
        </Grid>
      )}

      {tab === 1 && operational && (
        <Paper>
          <TableContainer>
            <Table size="small">
              <TableHead><TableRow>
                <TableCell>Event Type</TableCell><TableCell>Count</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {operational.eventsByType?.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell>{row.eventType}</TableCell>
                    <TableCell>{row.count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {tab === 2 && financial && (
        <Paper>
          <TableContainer>
            <Table size="small">
              <TableHead><TableRow>
                <TableCell>Cost Center</TableCell><TableCell>Budget</TableCell><TableCell>Spent</TableCell><TableCell>Utilization</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {financial.budgetUtilization?.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell>{row.costCenter}</TableCell>
                    <TableCell>${row.budget?.toLocaleString()}</TableCell>
                    <TableCell>${row.spent?.toLocaleString()}</TableCell>
                    <TableCell>{row.utilization?.toFixed(1)}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
}
