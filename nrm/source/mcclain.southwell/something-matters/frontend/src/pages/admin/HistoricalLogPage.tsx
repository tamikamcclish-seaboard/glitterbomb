import { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Typography,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  TablePagination,
  Snackbar,
  Alert,
  CircularProgress,
} from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import {
  searchVisitors,
  exportVisitorsCsv,
  type VisitorResponse,
} from '../../services/visitorService';

function thirtyDaysAgo(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function HistoricalLogPage() {
  const [rows, setRows] = useState<VisitorResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [from, setFrom] = useState(thirtyDaysAgo);
  const [to, setTo] = useState(todayStr);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await searchVisitors({
        from,
        to,
        search: search || undefined,
        page: page + 1,
        pageSize,
      });
      setRows(data.items);
      setTotal(data.total);
    } catch {
      setError('Failed to load visitor history');
    } finally {
      setLoading(false);
    }
  }, [from, to, search, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExport = async () => {
    try {
      await exportVisitorsCsv({ from, to, search: search || undefined });
    } catch {
      setError('Failed to export CSV');
    }
  };

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        Historical Visitor Log
      </Typography>

      {/* Filter row */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, my: 2, alignItems: 'center' }}>
        <TextField
          label="From"
          type="date"
          size="small"
          value={from}
          onChange={(e) => { setFrom(e.target.value); setPage(0); }}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="To"
          type="date"
          size="small"
          value={to}
          onChange={(e) => { setTo(e.target.value); setPage(0); }}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          placeholder="Search…"
          size="small"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          sx={{ width: 240 }}
        />
        <Button
          variant="outlined"
          startIcon={<FileDownloadIcon />}
          onClick={handleExport}
          sx={{ minHeight: 44 }}
        >
          Export CSV
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <TableContainer component={Paper} elevation={0}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'primary.main' }}>
                  {['Date', 'Time', 'Visitor Name', 'Company', 'Purpose', 'Host Contact'].map(
                    (h) => (
                      <TableCell key={h} sx={{ color: '#fff', fontWeight: 700 }}>
                        {h}
                      </TableCell>
                    ),
                  )}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">No records found</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((v) => (
                    <TableRow key={v.id} hover>
                      <TableCell>{v.signInDate}</TableCell>
                      <TableCell>{v.signInTime}</TableCell>
                      <TableCell>{v.firstName} {v.lastName}</TableCell>
                      <TableCell>{v.company}</TableCell>
                      <TableCell>{v.purposeName}</TableCell>
                      <TableCell>{v.hostContactName}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            component="div"
            count={total}
            page={page}
            onPageChange={(_, p) => setPage(p)}
            rowsPerPage={pageSize}
            onRowsPerPageChange={(e) => {
              setPageSize(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[10, 20, 50]}
          />
        </>
      )}

      <Snackbar open={!!error} autoHideDuration={5000} onClose={() => setError('')}>
        <Alert severity="error" onClose={() => setError('')}>{error}</Alert>
      </Snackbar>
    </Box>
  );
}
