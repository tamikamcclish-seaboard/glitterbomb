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
  Chip,
  InputAdornment,
  Snackbar,
  Alert,
  CircularProgress,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { getTodayVisitors, type VisitorResponse } from '../../services/visitorService';

function statusChip(status: string) {
  const s = status?.toLowerCase() ?? '';
  if (s === 'sent') return <Chip label="Sent" size="small" sx={{ bgcolor: '#4caf50', color: '#fff' }} />;
  if (s === 'failed') return <Chip label="Failed" size="small" sx={{ bgcolor: '#f44336', color: '#fff' }} />;
  return <Chip label={status || 'Pending'} size="small" sx={{ bgcolor: '#9e9e9e', color: '#fff' }} />;
}

export default function DashboardPage() {
  const [visitors, setVisitors] = useState<VisitorResponse[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getTodayVisitors();
      setVisitors(data);
    } catch {
      setError('Failed to load visitors');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, [load]);

  const filtered = visitors.filter((v) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      v.firstName.toLowerCase().includes(q) ||
      v.lastName.toLowerCase().includes(q) ||
      v.company?.toLowerCase().includes(q) ||
      v.purposeName?.toLowerCase().includes(q) ||
      v.hostContactName?.toLowerCase().includes(q)
    );
  });

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        Today's Visitors
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        {today}
      </Typography>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, my: 2 }}>
        <TextField
          placeholder="Search visitors…"
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: 320 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            },
          }}
        />
        <Typography variant="body2" color="text.secondary">
          Showing {filtered.length} visitor{filtered.length !== 1 ? 's' : ''} today
        </Typography>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper} elevation={0}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'primary.main' }}>
                {['Time', 'Visitor Name', 'Company', 'Purpose', 'Host Contact', 'Notification'].map(
                  (h) => (
                    <TableCell key={h} sx={{ color: '#fff', fontWeight: 700 }}>
                      {h}
                    </TableCell>
                  ),
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No visitors yet today</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((v) => (
                  <TableRow key={v.id} hover>
                    <TableCell>{v.signInTime}</TableCell>
                    <TableCell>{v.firstName} {v.lastName}</TableCell>
                    <TableCell>{v.company}</TableCell>
                    <TableCell>{v.purposeName}</TableCell>
                    <TableCell>{v.hostContactName}</TableCell>
                    <TableCell>{statusChip(v.notificationStatus)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Snackbar open={!!error} autoHideDuration={5000} onClose={() => setError('')}>
        <Alert severity="error" onClose={() => setError('')}>{error}</Alert>
      </Snackbar>
    </Box>
  );
}
