import { useEffect, useState, useCallback } from 'react';
import {
  Typography, Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, TablePagination, Button, Alert, CircularProgress, Snackbar, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, TextField, IconButton, Tooltip
} from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import SendIcon from '@mui/icons-material/Send';
import StatusChip from '../components/shared/StatusChip';
import EmptyState from '../components/shared/EmptyState';
import { payrollApi } from '../api/payrollApi';
import type { PayrollExportItem, PagedResult } from '../types/models';

export default function PayrollExportsPage() {
  const [data, setData] = useState<PagedResult<PayrollExportItem> | null>(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [snackMsg, setSnackMsg] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [targetSystem, setTargetSystem] = useState('ADP');

  const load = useCallback(() => {
    setLoading(true);
    payrollApi.list({ page: page + 1, pageSize: 25 })
      .then(r => setData(r.data))
      .catch(() => setError('Failed to load exports'))
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const handleTriggerExport = async () => {
    try {
      const result = await payrollApi.triggerExport(targetSystem);
      setSnackMsg(`Export completed: ${result.data.transactionCount} transactions, $${result.data.totalAmount}`);
      setExportOpen(false);
      load();
    } catch { setSnackMsg('Export failed'); }
  };

  const handleDownload = async (id: number, format: string) => {
    try {
      const response = await payrollApi.download(id, format);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `payroll-export-${id}.${format}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch { setSnackMsg('Download failed'); }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h1">Payroll Exports</Typography>
        <Button variant="contained" startIcon={<SendIcon />} onClick={() => setExportOpen(true)}>New Export</Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
      : !data?.items.length ? <EmptyState message="No exports yet" />
      : (
        <Paper>
          <TableContainer>
            <Table size="small">
              <TableHead><TableRow>
                <TableCell>ID</TableCell><TableCell>Target</TableCell><TableCell>Method</TableCell>
                <TableCell>Status</TableCell><TableCell>Count</TableCell><TableCell>Amount</TableCell>
                <TableCell>Date</TableCell><TableCell>Actions</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {data.items.map(exp => (
                  <TableRow key={exp.id} hover>
                    <TableCell>{exp.id}</TableCell>
                    <TableCell>{exp.targetSystem}</TableCell>
                    <TableCell>{exp.exportMethod}</TableCell>
                    <TableCell><StatusChip status={exp.status} /></TableCell>
                    <TableCell>{exp.transactionCount}</TableCell>
                    <TableCell>${exp.totalAmount.toLocaleString()}</TableCell>
                    <TableCell>{exp.completedAt ? new Date(exp.completedAt).toLocaleDateString() : '—'}</TableCell>
                    <TableCell>
                      <Tooltip title="CSV"><IconButton size="small" onClick={() => handleDownload(exp.id, 'csv')}><FileDownloadIcon fontSize="small" /></IconButton></Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination component="div" count={data.totalCount} page={page} onPageChange={(_, p) => setPage(p)} rowsPerPage={25} rowsPerPageOptions={[25]} />
        </Paper>
      )}

      <Dialog open={exportOpen} onClose={() => setExportOpen(false)}>
        <DialogTitle>Trigger Payroll Export</DialogTitle>
        <DialogContent>
          <TextField select label="Target System" fullWidth value={targetSystem} onChange={e => setTargetSystem(e.target.value)} sx={{ mt: 1 }}>
            <MenuItem value="ADP">ADP</MenuItem>
            <MenuItem value="UKG">UKG</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setExportOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleTriggerExport}>Export</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snackMsg} autoHideDuration={4000} onClose={() => setSnackMsg('')} message={snackMsg} />
    </Box>
  );
}
