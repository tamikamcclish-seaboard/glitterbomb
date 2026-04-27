import { useEffect, useState } from 'react';
import {
  Typography, Box, Grid, Card, CardContent, LinearProgress, Alert, CircularProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper
} from '@mui/material';
import MetricCard from '../components/shared/MetricCard';
import { budgetApi } from '../api/budgetApi';
import type { BudgetSummary, Budget } from '../types/models';

export default function BudgetDashboardPage() {
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([budgetApi.summary(), budgetApi.list()])
      .then(([s, b]) => { setSummary(s.data); setBudgets(b.data); })
      .catch(() => setError('Failed to load budget data'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
  if (error) return <Alert severity="error">{error}</Alert>;

  const totalBudget = budgets.reduce((sum, b) => sum + b.annualBudget, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spentToDate, 0);
  const utilPct = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  return (
    <Box>
      <Typography variant="h1" gutterBottom>Budget Dashboard</Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Total Budget" value={`$${totalBudget.toLocaleString()}`} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Total Spent" value={`$${totalSpent.toLocaleString()}`} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Remaining" value={`$${(totalBudget - totalSpent).toLocaleString()}`} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Utilization" value={`${utilPct.toFixed(1)}%`} />
        </Grid>
      </Grid>

      <Typography variant="h2" gutterBottom>Cost Center Breakdown</Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {budgets.map(b => {
          const pct = b.annualBudget > 0 ? (b.spentToDate / b.annualBudget) * 100 : 0;
          return (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={b.id}>
              <Card>
                <CardContent>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{b.costCenter}</Typography>
                  <Typography variant="h3" sx={{ my: 1 }}>${b.spentToDate.toLocaleString()} / ${b.annualBudget.toLocaleString()}</Typography>
                  <LinearProgress variant="determinate" value={Math.min(pct, 100)} color={pct > 90 ? 'error' : pct > 70 ? 'warning' : 'primary'} sx={{ height: 8, borderRadius: 4, mb: 0.5 }} />
                  <Typography variant="caption" color="text.secondary">{pct.toFixed(1)}% utilized &bull; FY{b.fiscalYear}</Typography>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {summary && (
        <>
          <Typography variant="h2" gutterBottom>Budget Summary</Typography>
          <Paper>
            <TableContainer>
              <Table size="small">
                <TableHead><TableRow>
                  <TableCell>Cost Center</TableCell><TableCell>Budget</TableCell><TableCell>Spent</TableCell><TableCell>Remaining</TableCell><TableCell>Utilization</TableCell>
                </TableRow></TableHead>
                <TableBody>
                  {summary.budgets.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell>{b.costCenter}</TableCell>
                      <TableCell>${b.annualBudget.toLocaleString()}</TableCell>
                      <TableCell>${b.spentToDate.toLocaleString()}</TableCell>
                      <TableCell>${b.remainingBudget.toLocaleString()}</TableCell>
                      <TableCell>{b.utilizationPercent.toFixed(1)}%</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}
    </Box>
  );
}
