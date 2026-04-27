import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, Tabs, Tab, Skeleton,
  Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Stack, IconButton, Tooltip,
} from '@mui/material';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import ReplayIcon from '@mui/icons-material/Replay';
import { getPendingApprovals, approveInvestment, rejectInvestment, returnInvestment } from '../../api/approvals';
import { getInvestments, type InvestmentSummary } from '../../api/investments';
import { useAuth } from '../../auth/AuthContext';
import { statusColors } from '../../theme/statusColors';

const formatCurrency = (val: number | null) =>
  val != null ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : '—';

const formatDate = (val: string | null) =>
  val ? new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

const formatCategory = (cat: string) =>
  cat.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

type ActionType = 'approve' | 'reject' | 'return';

interface ActionDialogState {
  open: boolean;
  type: ActionType;
  investmentId: number;
  arNumber: string;
}

function KpiCard({ label, value, loading }: { label: string; value: string | number; loading: boolean }) {
  return (
    <Paper elevation={0} sx={{ p: 2.5, border: '1px solid', borderColor: 'divider', height: '100%' }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
        {label}
      </Typography>
      {loading ? (
        <Skeleton width={80} height={36} />
      ) : (
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          {value}
        </Typography>
      )}
    </Paper>
  );
}

export default function MyApprovalsPage() {
  const navigate = useNavigate();
  const { helmUser } = useAuth();

  const [pending, setPending] = useState<InvestmentSummary[]>([]);
  const [activeARs, setActiveARs] = useState<InvestmentSummary[]>([]);
  const [decidedARs, setDecidedARs] = useState<InvestmentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [submittedTab, setSubmittedTab] = useState(0);

  const [actionDialog, setActionDialog] = useState<ActionDialogState>({
    open: false, type: 'approve', investmentId: 0, arNumber: '',
  });
  const [actionComment, setActionComment] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);

  useEffect(() => { document.title = 'My Approvals — HELM'; }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [pendingData, activeData, decidedData] = await Promise.all([
        getPendingApprovals(),
        getInvestments({ status: 'unsubmitted,pending,remanded', pageSize: 50, sortBy: 'createdAt', sortDir: 'desc' }),
        getInvestments({ status: 'approved,denied,closed,invalidated', pageSize: 20, sortBy: 'createdAt', sortDir: 'desc' }),
      ]);

      setPending(pendingData);

      // Filter to only investments where current user is the requestor
      const userEmail = helmUser?.email?.toLowerCase();
      const filterByRequestor = (items: InvestmentSummary[]) =>
        userEmail
          ? items.filter(inv => {
              const reqName = inv.requestor;
              // Match by name since summary doesn't have email — check if helmUser name matches
              return reqName &&
                reqName.firstName === helmUser?.firstName &&
                reqName.lastName === helmUser?.lastName;
            })
          : items;

      setActiveARs(filterByRequestor(activeData.data));
      setDecidedARs(filterByRequestor(decidedData.data));
    } catch (err) {
      console.error('Failed to fetch approvals data:', err);
    } finally {
      setLoading(false);
    }
  }, [helmUser]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const pendingTotal = pending.reduce((sum, inv) => sum + (inv.requestedAmount || 0), 0);

  const openActionDialog = (type: ActionType, investmentId: number, arNumber: string) => {
    setActionDialog({ open: true, type, investmentId, arNumber });
    setActionComment('');
  };

  const closeActionDialog = () => {
    setActionDialog(prev => ({ ...prev, open: false }));
    setActionComment('');
  };

  const executeAction = async () => {
    setActionSubmitting(true);
    try {
      const { type, investmentId } = actionDialog;
      if (type === 'approve') {
        await approveInvestment(investmentId, actionComment || undefined);
      } else if (type === 'reject') {
        await rejectInvestment(investmentId, actionComment);
      } else {
        await returnInvestment(investmentId, actionComment);
      }
      closeActionDialog();
      await fetchData();
    } catch (err) {
      console.error('Action failed:', err);
    } finally {
      setActionSubmitting(false);
    }
  };

  const actionLabels: Record<ActionType, { label: string; color: 'success' | 'error' | 'warning' }> = {
    approve: { label: 'Approve', color: 'success' },
    reject: { label: 'Deny', color: 'error' },
    return: { label: 'Return for Revision', color: 'warning' },
  };

  const requiresComment = actionDialog.type === 'reject' || actionDialog.type === 'return';

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3 }}>My Approvals</Typography>

      {/* KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard label="Pending Your Approval" value={pending.length} loading={loading} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard label="Pending Amount" value={formatCurrency(pendingTotal)} loading={loading} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard label="Your Active ARs" value={activeARs.length} loading={loading} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard label="Actions Taken" value={0} loading={loading} />
        </Grid>
      </Grid>

      {/* Pending Approvals */}
      <Typography variant="h6" sx={{ mb: 1.5 }}>Pending Your Approval</Typography>
      <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', mb: 4 }}>
        <Table size="small" aria-label="Pending approvals">
          <TableHead>
            <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
              <TableCell>AR #</TableCell>
              <TableCell>Title</TableCell>
              <TableCell>Category</TableCell>
              <TableCell align="right">Amount</TableCell>
              <TableCell>Organization</TableCell>
              <TableCell>Requestor</TableCell>
              <TableCell>Submitted</TableCell>
              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <TableCell key={j}><Skeleton /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : pending.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                  No pending approvals
                </TableCell>
              </TableRow>
            ) : (
              pending.map((inv) => (
                <TableRow key={inv.id} hover>
                  <TableCell
                    sx={{ fontWeight: 600, fontFamily: 'monospace', cursor: 'pointer', color: 'primary.main' }}
                    onClick={() => navigate(`/investments/${inv.id}`)}
                  >
                    {inv.arNumber}
                  </TableCell>
                  <TableCell
                    sx={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', cursor: 'pointer' }}
                    onClick={() => navigate(`/investments/${inv.id}`)}
                  >
                    {inv.title}
                  </TableCell>
                  <TableCell sx={{ fontSize: 12 }}>{formatCategory(inv.category)}</TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(inv.requestedAmount)}</TableCell>
                  <TableCell sx={{ fontSize: 12 }}>{inv.segment?.name || '—'}</TableCell>
                  <TableCell sx={{ fontSize: 12 }}>
                    {inv.requestor ? `${inv.requestor.firstName} ${inv.requestor.lastName}` : '—'}
                  </TableCell>
                  <TableCell sx={{ fontSize: 12 }}>{formatDate(inv.createdAt)}</TableCell>
                  <TableCell align="center">
                    <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'center' }}>
                      <Tooltip title="Approve">
                        <IconButton size="small" color="success" aria-label="Approve" onClick={() => openActionDialog('approve', inv.id, inv.arNumber)}>
                          <CheckCircleOutlined fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Deny">
                        <IconButton size="small" color="error" aria-label="Deny" onClick={() => openActionDialog('reject', inv.id, inv.arNumber)}>
                          <CancelOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Return for Revision">
                        <IconButton size="small" color="warning" aria-label="Return for revision" onClick={() => openActionDialog('return', inv.id, inv.arNumber)}>
                          <ReplayIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Your Submitted ARs */}
      <Typography variant="h6" sx={{ mb: 1.5 }}>Your Submitted ARs</Typography>
      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', mb: 4 }}>
        <Tabs value={submittedTab} onChange={(_, v) => setSubmittedTab(v)} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
          <Tab label={`Active (${activeARs.length})`} />
          <Tab label={`Decided (${decidedARs.length})`} />
        </Tabs>

        <TableContainer>
          <Table size="small" aria-label="Your submitted ARs">
            <TableHead>
              <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
                <TableCell>AR #</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Date</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((_, j) => (
                      <TableCell key={j}><Skeleton /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (() => {
                const items = submittedTab === 0 ? activeARs : decidedARs;
                if (items.length === 0) {
                  return (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                        {submittedTab === 0 ? 'No active ARs' : 'No decided ARs'}
                      </TableCell>
                    </TableRow>
                  );
                }
                return items.map((inv) => {
                  const sc = statusColors[inv.status] || { bg: '#F3F4F6', text: '#6B7280', label: inv.status };
                  return (
                    <TableRow key={inv.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/investments/${inv.id}`)}>
                      <TableCell sx={{ fontWeight: 600, fontFamily: 'monospace' }}>{inv.arNumber}</TableCell>
                      <TableCell sx={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {inv.title}
                      </TableCell>
                      <TableCell>
                        <Chip label={sc.label} size="small" sx={{ bgcolor: sc.bg, color: sc.text, fontWeight: 600, fontSize: 11 }} />
                      </TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(inv.requestedAmount)}</TableCell>
                      <TableCell sx={{ fontSize: 12 }}>{formatDate(inv.createdAt)}</TableCell>
                    </TableRow>
                  );
                });
              })()}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Action Dialog */}
      <Dialog open={actionDialog.open} onClose={closeActionDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {actionLabels[actionDialog.type]?.label} — {actionDialog.arNumber}
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            multiline
            minRows={3}
            fullWidth
            label={requiresComment ? 'Comment (required)' : 'Comment (optional)'}
            value={actionComment}
            onChange={(e) => setActionComment(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeActionDialog} disabled={actionSubmitting}>Cancel</Button>
          <Button
            variant="contained"
            color={actionLabels[actionDialog.type]?.color}
            onClick={executeAction}
            disabled={actionSubmitting || (requiresComment && !actionComment.trim())}
          >
            {actionSubmitting ? 'Submitting...' : actionLabels[actionDialog.type]?.label}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
