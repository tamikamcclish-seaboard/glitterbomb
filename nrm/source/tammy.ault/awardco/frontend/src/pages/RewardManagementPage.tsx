import { useEffect, useState, useCallback } from 'react';
import {
  Typography, Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, TablePagination, TextField, MenuItem, Alert, CircularProgress, Tabs, Tab,
  Card, CardContent, Grid, Snackbar
} from '@mui/material';
import StatusChip from '../components/shared/StatusChip';
import EmptyState from '../components/shared/EmptyState';
import { rewardApi } from '../api/rewardApi';
import type { RewardTransaction, RewardSchedule, PagedResult } from '../types/models';

export default function RewardManagementPage() {
  const [tab, setTab] = useState(0);
  const [data, setData] = useState<PagedResult<RewardTransaction> | null>(null);
  const [schedule, setSchedule] = useState<RewardSchedule[]>([]);
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [snackMsg, setSnackMsg] = useState('');

  const loadRewards = useCallback(() => {
    setLoading(true);
    const params: Record<string, string | number> = { page: page + 1, pageSize: 25 };
    if (statusFilter) params.status = statusFilter;
    rewardApi.list(params)
      .then(r => setData(r.data))
      .catch(() => setError('Failed to load rewards'))
      .finally(() => setLoading(false));
  }, [page, statusFilter]);

  const loadSchedule = () => {
    rewardApi.getSchedule().then(r => setSchedule(r.data)).catch(() => {});
  };

  useEffect(() => { loadRewards(); loadSchedule(); }, [loadRewards]);

  return (
    <Box>
      <Typography variant="h1" gutterBottom>Reward Management</Typography>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Transactions" />
        <Tab label="Reward Schedule" />
      </Tabs>

      {tab === 0 && (
        <>
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <TextField select label="Status" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(0); }} size="small" sx={{ minWidth: 160 }}>
              <MenuItem value="">All</MenuItem>
              <MenuItem value="Pending">Pending</MenuItem>
              <MenuItem value="Selected">Selected</MenuItem>
              <MenuItem value="Finalized">Finalized</MenuItem>
              <MenuItem value="ExportedToPayroll">Exported</MenuItem>
            </TextField>
          </Box>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
          : !data?.items.length ? <EmptyState message="No reward transactions" />
          : (
            <Paper>
              <TableContainer>
                <Table size="small">
                  <TableHead><TableRow>
                    <TableCell>Employee</TableCell><TableCell>Amount</TableCell><TableCell>Type</TableCell>
                    <TableCell>Cost Center</TableCell><TableCell>Status</TableCell><TableCell>Date</TableCell>
                  </TableRow></TableHead>
                  <TableBody>
                    {data.items.map(r => (
                      <TableRow key={r.id} hover>
                        <TableCell>{r.employeeName}</TableCell>
                        <TableCell>${r.monetaryAmount}</TableCell>
                        <TableCell>{r.giftType?.replace(/([A-Z])/g, ' $1').trim() ?? '—'}</TableCell>
                        <TableCell>{r.costCenter}</TableCell>
                        <TableCell><StatusChip status={r.status} /></TableCell>
                        <TableCell>{r.selectedAt ? new Date(r.selectedAt).toLocaleDateString() : '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <TablePagination component="div" count={data.totalCount} page={page} onPageChange={(_, p) => setPage(p)} rowsPerPage={25} rowsPerPageOptions={[25]} />
            </Paper>
          )}
        </>
      )}

      {tab === 1 && (
        <Grid container spacing={2}>
          {schedule.map(s => (
            <Grid size={{ xs: 12, sm: 6, md: 3 }} key={s.id}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="h2" color="primary">{s.milestoneYear} Years</Typography>
                  <Typography variant="h3" sx={{ my: 1 }}>${s.rewardAmount}</Typography>
                  <StatusChip status={s.isActive ? 'Completed' : 'Pending'} />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Snackbar open={!!snackMsg} autoHideDuration={4000} onClose={() => setSnackMsg('')} message={snackMsg} />
    </Box>
  );
}
