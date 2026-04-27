import { useEffect, useState, useCallback } from 'react';
import {
  Typography, Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, TablePagination, TextField, MenuItem, Button, Alert, CircularProgress, Dialog,
  DialogTitle, DialogContent, DialogActions, Snackbar
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import StatusChip from '../components/shared/StatusChip';
import EmptyState from '../components/shared/EmptyState';
import { recognitionApi } from '../api/recognitionApi';
import type { RecognitionEvent, PagedResult, RecognitionRunResult } from '../types/models';

const EVENT_TYPES = ['', 'Birthday', 'ServiceAnniversary', 'MilestoneAnniversary', 'FirstDay'];

export default function RecognitionEventsPage() {
  const [data, setData] = useState<PagedResult<RecognitionEvent> | null>(null);
  const [page, setPage] = useState(0);
  const [eventType, setEventType] = useState('');
  const [costCenter, setCostCenter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [triggerOpen, setTriggerOpen] = useState(false);
  const [triggerDate, setTriggerDate] = useState(new Date().toISOString().split('T')[0]);
  const [, setTriggerResult] = useState<RecognitionRunResult | null>(null);
  const [snackMsg, setSnackMsg] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string | number> = { page: page + 1, pageSize: 25 };
    if (eventType) params.eventType = eventType;
    if (costCenter) params.costCenter = costCenter;
    recognitionApi.list(params)
      .then(r => setData(r.data))
      .catch(() => setError('Failed to load events'))
      .finally(() => setLoading(false));
  }, [page, eventType, costCenter]);

  useEffect(() => { load(); }, [load]);

  const handleManualTrigger = async () => {
    try {
      const result = await recognitionApi.manualTrigger(triggerDate);
      setTriggerResult(result.data);
      setSnackMsg(`Detected ${result.data.totalEvents} events`);
      setTriggerOpen(false);
      load();
    } catch {
      setSnackMsg('Manual trigger failed');
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h1">Recognition Events</Typography>
        <Button variant="contained" startIcon={<PlayArrowIcon />} onClick={() => setTriggerOpen(true)}>
          Manual Trigger
        </Button>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <TextField select label="Event Type" value={eventType} onChange={e => { setEventType(e.target.value); setPage(0); }} size="small" sx={{ minWidth: 180 }}>
          <MenuItem value="">All Types</MenuItem>
          {EVENT_TYPES.filter(Boolean).map(t => <MenuItem key={t} value={t}>{t.replace(/([A-Z])/g, ' $1').trim()}</MenuItem>)}
        </TextField>
        <TextField label="Cost Center" value={costCenter} onChange={e => { setCostCenter(e.target.value); setPage(0); }} size="small" placeholder="Filter by cost center" />
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
      ) : !data?.items.length ? (
        <EmptyState message="No recognition events found" />
      ) : (
        <Paper>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Employee</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Years</TableCell>
                  <TableCell>Delivery</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Reward</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.items.map(evt => (
                  <TableRow key={evt.id} hover>
                    <TableCell>{evt.employeeName}</TableCell>
                    <TableCell>{evt.eventType.replace(/([A-Z])/g, ' $1').trim()}</TableCell>
                    <TableCell>{new Date(evt.eventDate).toLocaleDateString()}</TableCell>
                    <TableCell>{evt.yearsOfService ?? '—'}</TableCell>
                    <TableCell>{evt.deliveryMethod}</TableCell>
                    <TableCell><StatusChip status={evt.deliveryStatus} /></TableCell>
                    <TableCell>{evt.hasMonetaryReward ? `$${evt.rewardAmount}` : '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination component="div" count={data.totalCount} page={page} onPageChange={(_, p) => setPage(p)} rowsPerPage={25} rowsPerPageOptions={[25]} />
        </Paper>
      )}

      <Dialog open={triggerOpen} onClose={() => setTriggerOpen(false)}>
        <DialogTitle>Manual Recognition Trigger</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Run recognition engine for a specific date. This will detect events and send notifications.
          </Typography>
          <TextField type="date" label="Date" fullWidth value={triggerDate} onChange={e => setTriggerDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTriggerOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleManualTrigger}>Run</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snackMsg} autoHideDuration={4000} onClose={() => setSnackMsg('')} message={snackMsg} />
    </Box>
  );
}
