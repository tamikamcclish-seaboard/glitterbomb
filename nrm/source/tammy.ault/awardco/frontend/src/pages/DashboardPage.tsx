import { useEffect, useState } from 'react';
import { Typography, Box, Grid, Alert, CircularProgress, Card, CardContent, List, ListItem, ListItemText } from '@mui/material';
import CakeIcon from '@mui/icons-material/Cake';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import PrintIcon from '@mui/icons-material/Print';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import MetricCard from '../components/shared/MetricCard';
import StatusChip from '../components/shared/StatusChip';
import { reportApi } from '../api/reportApi';
import { budgetApi } from '../api/budgetApi';
import { configApi } from '../api/configApi';
import type { Metrics, IntegrationStatus, BudgetSummary } from '../types/models';

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [integration, setIntegration] = useState<IntegrationStatus | null>(null);
  const [budgetSummary, setBudgetSummary] = useState<BudgetSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      reportApi.metrics().then(r => setMetrics(r.data)),
      configApi.integrationStatus().then(r => setIntegration(r.data)),
      budgetApi.summary().then(r => setBudgetSummary(r.data)),
    ])
      .catch(() => setError('Failed to load dashboard data'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>;
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <Box>
      <Typography variant="h1" gutterBottom>HR Dashboard</Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Events / Month" value={metrics?.eventsPerMonth ?? 0} icon={<CakeIcon fontSize="inherit" />} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Claim Rate" value={`${metrics?.claimRatePercent ?? 0}%`} icon={<CardGiftcardIcon fontSize="inherit" />} color="#2E7D32" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Cost / Event" value={`$${metrics?.costPerEvent?.toFixed(2) ?? '0.00'}`} icon={<AccountBalanceWalletIcon fontSize="inherit" />} color="#ED6C02" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Budget Utilization" value={`${budgetSummary?.overallUtilization ?? 0}%`} icon={<PrintIcon fontSize="inherit" />} color="#0288D1" />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h3" gutterBottom>Budget by Cost Center</Typography>
              {budgetSummary?.budgets.map(b => (
                <Box key={b.costCenter} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1, borderBottom: '1px solid #eee' }}>
                  <Typography variant="body2">{b.costCenter}</Typography>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>${b.spentToDate.toLocaleString()} / ${b.annualBudget.toLocaleString()}</Typography>
                    <Typography variant="caption" color="text.secondary">{b.utilizationPercent}%</Typography>
                  </Box>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h3" gutterBottom>Integration Health</Typography>
              {integration && (
                <List dense>
                  {Object.entries(integration).map(([key, val]) => (
                    <ListItem key={key} sx={{ px: 0 }}>
                      <ListItemText
                        primary={key.replace(/([A-Z])/g, ' $1').trim()}
                        secondary={val.lastRunTime ? new Date(val.lastRunTime).toLocaleString() : 'Never run'}
                      />
                      <StatusChip status={val.status} />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
