import { useEffect, useState, useCallback } from 'react';
import {
  Typography, Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, TablePagination, Button, Alert, CircularProgress, Snackbar, IconButton, Tooltip, TextField, MenuItem
} from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import StatusChip from '../components/shared/StatusChip';
import EmptyState from '../components/shared/EmptyState';
import { cardApi } from '../api/cardApi';
import type { CardQueueItem, PagedResult } from '../types/models';

export default function CardQueuePage() {
  const [data, setData] = useState<PagedResult<CardQueueItem> | null>(null);
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [snackMsg, setSnackMsg] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string | number> = { page: page + 1, pageSize: 25 };
    if (statusFilter) params.status = statusFilter;
    cardApi.queue(params)
      .then(r => setData(r.data))
      .catch(() => setError('Failed to load card queue'))
      .finally(() => setLoading(false));
  }, [page, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const handleBatchPrint = async () => {
    try {
      const result = await cardApi.batchPrint();
      setSnackMsg(`Generated ${result.data.generatedCount} cards`);
      load();
    } catch { setSnackMsg('Batch print failed'); }
  };

  const handleStatusUpdate = async (id: number, status: string) => {
    try {
      await cardApi.updateStatus(id, status);
      setSnackMsg(`Card updated to ${status}`);
      load();
    } catch { setSnackMsg('Status update failed'); }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h1">Physical Card Queue</Typography>
        <Button variant="contained" startIcon={<PrintIcon />} onClick={handleBatchPrint}>Batch Generate</Button>
      </Box>

      <Box sx={{ mb: 2 }}>
        <TextField select label="Status" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(0); }} size="small" sx={{ minWidth: 160 }}>
          <MenuItem value="">All</MenuItem>
          <MenuItem value="Queued">Queued</MenuItem>
          <MenuItem value="Generated">Generated</MenuItem>
          <MenuItem value="Printed">Printed</MenuItem>
          <MenuItem value="Distributed">Distributed</MenuItem>
        </TextField>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
      : !data?.items.length ? <EmptyState message="No cards in queue" />
      : (
        <Paper>
          <TableContainer>
            <Table size="small">
              <TableHead><TableRow>
                <TableCell>Employee</TableCell><TableCell>Event</TableCell><TableCell>Date</TableCell>
                <TableCell>Status</TableCell><TableCell>Queued</TableCell><TableCell>Actions</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {data.items.map(card => (
                  <TableRow key={card.id} hover>
                    <TableCell>{card.employeeName}</TableCell>
                    <TableCell>{card.eventType.replace(/([A-Z])/g, ' $1').trim()}</TableCell>
                    <TableCell>{new Date(card.eventDate).toLocaleDateString()}</TableCell>
                    <TableCell><StatusChip status={card.cardStatus} /></TableCell>
                    <TableCell>{new Date(card.queuedAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      {card.cardStatus === 'Generated' && (
                        <Tooltip title="Mark Printed"><IconButton size="small" onClick={() => handleStatusUpdate(card.id, 'Printed')}><PrintIcon fontSize="small" /></IconButton></Tooltip>
                      )}
                      {card.cardStatus === 'Printed' && (
                        <Tooltip title="Mark Distributed"><IconButton size="small" onClick={() => handleStatusUpdate(card.id, 'Distributed')}><LocalShippingIcon fontSize="small" /></IconButton></Tooltip>
                      )}
                      {card.cardStatus === 'Distributed' && <CheckCircleIcon fontSize="small" color="success" />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination component="div" count={data.totalCount} page={page} onPageChange={(_, p) => setPage(p)} rowsPerPage={25} rowsPerPageOptions={[25]} />
        </Paper>
      )}
      <Snackbar open={!!snackMsg} autoHideDuration={4000} onClose={() => setSnackMsg('')} message={snackMsg} />
    </Box>
  );
}
