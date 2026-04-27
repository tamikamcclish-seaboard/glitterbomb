import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Chip, Paper, Grid, LinearProgress, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  CircularProgress,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { getBudget } from '../../api/budgets';

const fmt = (val: number | null | undefined) =>
  val != null ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 0 })}` : '—';

const statusChipColor: Record<string, 'default' | 'warning' | 'success' | 'error'> = {
  draft: 'default',
  active: 'success',
  closed: 'error',
};

interface BudgetDetail {
  id: number;
  name: string;
  fiscalYear: number;
  totalAmount: number;
  allocatedAmount: number;
  spentAmount: number;
  status: string;
  notes: string | null;
  segment: { id: number; name: string; code: string } | null;
  lineItems: Array<{ id: number; category: string; description: string | null; amount: number }>;
  investments: Array<{
    id: number;
    arNumber: string;
    title: string;
    category: string;
    status: string;
    requestedAmount: number;
    approvedAmount: number | null;
    spentAmount: number;
  }>;
}

function KpiCard({ label, value, icon, color, subtitle }: {
  label: string; value: string; icon: React.ReactNode; color: string; subtitle?: string;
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
          {subtitle && (
            <Typography variant="caption" color="text.secondary">{subtitle}</Typography>
          )}
        </Box>
      </Stack>
    </Paper>
  );
}

export default function BudgetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [budget, setBudget] = useState<BudgetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (budget) document.title = `${budget.name} — HELM`;
  }, [budget]);

  const loadBudget = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getBudget(Number(id));
      setBudget(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load budget');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadBudget(); }, [loadBudget]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !budget) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="error">{error || 'Budget not found'}</Typography>
        <Button sx={{ mt: 2 }} onClick={() => navigate('/budgets')}>Back to Budgets</Button>
      </Paper>
    );
  }

  const utilization = budget.totalAmount > 0
    ? (budget.spentAmount / budget.totalAmount) * 100
    : 0;

  const lineItemsTotal = budget.lineItems.reduce((sum, li) => sum + li.amount, 0);

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
            <Typography variant="h4">{budget.name}</Typography>
            <Chip
              label={budget.status.charAt(0).toUpperCase() + budget.status.slice(1)}
              color={statusChipColor[budget.status] ?? 'default'}
              size="small"
            />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            FY {budget.fiscalYear} · {budget.segment?.name ?? 'No segment'}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/budgets')}>
            Back
          </Button>
          <Button variant="contained" startIcon={<EditIcon />} onClick={() => navigate(`/budgets/${budget.id}/edit`)}>
            Edit
          </Button>
        </Stack>
      </Box>

      {/* KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            label="Total Amount"
            value={fmt(budget.totalAmount)}
            icon={<AccountBalanceIcon sx={{ color: '#02519B', fontSize: 28 }} />}
            color="#02519B"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            label="Allocated"
            value={fmt(budget.allocatedAmount)}
            icon={<CheckCircleIcon sx={{ color: '#10B981', fontSize: 28 }} />}
            color="#10B981"
            subtitle={budget.totalAmount > 0
              ? `${((budget.allocatedAmount / budget.totalAmount) * 100).toFixed(1)}% of total`
              : undefined}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            label="Spent"
            value={fmt(budget.spentAmount)}
            icon={<ReceiptLongIcon sx={{ color: '#F59E0B', fontSize: 28 }} />}
            color="#F59E0B"
            subtitle={budget.totalAmount > 0 ? `${utilization.toFixed(1)}% utilized` : undefined}
          />
        </Grid>
      </Grid>

      {/* Utilization Progress */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Budget Utilization — {utilization.toFixed(1)}%
        </Typography>
        <LinearProgress
          variant="determinate"
          value={Math.min(utilization, 100)}
          sx={{ height: 10, borderRadius: 5 }}
          color={utilization > 100 ? 'error' : utilization > 80 ? 'warning' : 'primary'}
        />
      </Paper>

      {/* Line Items */}
      {budget.lineItems.length > 0 && (
        <Paper sx={{ mb: 3 }}>
          <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
              <Typography variant="h6">Line Items</Typography>
          </Box>
          <TableContainer>
            <Table size="small" aria-label="Budget line items">
              <TableHead>
                <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
                  <TableCell>Category</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell align="right">Amount</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {budget.lineItems.map(li => (
                  <TableRow key={li.id} hover>
                    <TableCell>{li.category}</TableCell>
                    <TableCell>{li.description || '—'}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{fmt(li.amount)}</TableCell>
                  </TableRow>
                ))}
                <TableRow sx={{ '& td': { fontWeight: 700, borderTop: 2, borderColor: 'divider' } }}>
                  <TableCell colSpan={2}>Total</TableCell>
                  <TableCell align="right">{fmt(lineItemsTotal)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Linked Investments */}
      {budget.investments.length > 0 && (
        <Paper sx={{ mb: 3 }}>
          <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
              <Typography variant="h6">Linked Investments</Typography>
          </Box>
          <TableContainer>
            <Table size="small" aria-label="Linked investments">
              <TableHead>
                <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
                  <TableCell>AR#</TableCell>
                  <TableCell>Title</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Requested</TableCell>
                  <TableCell align="right">Approved</TableCell>
                  <TableCell align="right">Spent</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {budget.investments.map(inv => (
                  <TableRow
                    key={inv.id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/investments/${inv.id}`)}
                  >
                    <TableCell>{inv.arNumber}</TableCell>
                    <TableCell>{inv.title}</TableCell>
                    <TableCell>{inv.category.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</TableCell>
                    <TableCell>
                      <Chip label={inv.status} size="small" />
                    </TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{fmt(inv.requestedAmount)}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{fmt(inv.approvedAmount)}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{fmt(inv.spentAmount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Notes */}
      {budget.notes && (
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>Notes</Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{budget.notes}</Typography>
        </Paper>
      )}
    </Box>
  );
}
