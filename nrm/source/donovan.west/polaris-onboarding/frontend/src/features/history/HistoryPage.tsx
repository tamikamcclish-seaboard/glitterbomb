import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Alert,
  TextField,
  InputAdornment,
  Chip,
  Button,
  Tooltip,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import DownloadIcon from '@mui/icons-material/Download';
import { getOnboardingRequests } from '../../services/api.service';
import type { OnboardingRequest } from '@polaris-onboarding/shared';

function exportCsv(rows: OnboardingRequest[]): void {
  const headers = [
    'ID',
    'First Name',
    'Last Name',
    'Email',
    'Phone',
    'Security Group',
    'Locations',
    'Contract Company',
    'Submitted By',
    'Submitted At',
    'Status',
    'Approved By',
    'Approved At',
  ];

  const escape = (val: string | number | null | undefined): string => {
    if (val === null || val === undefined) return '';
    const str = String(val).replace(/\r?\n/g, ' ');
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"`
      : str;
  };

  const csvRows = rows.map((r) => [
    escape(r.id),
    escape(r.firstName),
    escape(r.lastName),
    escape(r.email),
    escape(r.phone),
    escape(r.securityGroupName),
    escape(r.locations ? r.locations.split('\n').filter(Boolean).join('; ') : ''),
    escape(r.contractCompanyName),
    escape(r.submittedBy),
    escape(new Date(r.submittedAt).toLocaleString()),
    escape(r.status),
    escape(r.approvedBy),
    escape(r.approvedAt ? new Date(r.approvedAt).toLocaleString() : ''),
  ].join(','));

  const csv = [headers.join(','), ...csvRows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `polaris-onboarding-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function HistoryPage() {
  const [requests, setRequests] = useState<OnboardingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await getOnboardingRequests();
        setRequests(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load requests');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = requests.filter((r) => {
    const term = search.toLowerCase();
    return (
      r.firstName.toLowerCase().includes(term) ||
      r.lastName.toLowerCase().includes(term) ||
      r.email.toLowerCase().includes(term) ||
      r.securityGroupName.toLowerCase().includes(term) ||
      r.submittedBy.toLowerCase().includes(term)
    );
  });

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Request History
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
        <TextField
          size="small"
          placeholder="Search by name, email, or group..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: 350 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
        />
        <Tooltip title={filtered.length === 0 ? 'No records to export' : `Export ${filtered.length} record${filtered.length === 1 ? '' : 's'} as CSV`}>
          <span>
            <Button
              variant="outlined"
              size="small"
              startIcon={<DownloadIcon />}
              onClick={() => exportCsv(filtered)}
              disabled={filtered.length === 0}
            >
              Export CSV
            </Button>
          </span>
        </Tooltip>
      </Box>

      {filtered.length === 0 ? (
        <Alert severity="info">
          {requests.length === 0
            ? 'No access requests have been submitted yet.'
            : 'No requests match your search.'}
        </Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>Name</strong></TableCell>
                <TableCell><strong>Email</strong></TableCell>
                <TableCell><strong>Phone</strong></TableCell>
                <TableCell><strong>Security Group</strong></TableCell>
                <TableCell><strong>Locations</strong></TableCell>
                <TableCell><strong>Contract Company</strong></TableCell>
                <TableCell><strong>Submitted By</strong></TableCell>
                <TableCell><strong>Submitted At</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell><strong>Approved By</strong></TableCell>
                <TableCell><strong>Approved At</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.firstName} {r.lastName}</TableCell>
                  <TableCell>{r.email}</TableCell>
                  <TableCell>{r.phone}</TableCell>
                  <TableCell>{r.securityGroupName}</TableCell>
                  <TableCell>
                    {r.locations
                      ? r.locations.split('\n').filter(Boolean).join(', ')
                      : '—'}
                  </TableCell>
                  <TableCell>{r.contractCompanyName || '—'}</TableCell>
                  <TableCell>{r.submittedBy}</TableCell>
                  <TableCell>
                    {new Date(r.submittedAt).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    {r.status === 'approved' ? (
                      <Chip label="Approved" color="success" size="small" />
                    ) : r.status === 'denied' ? (
                      <Chip label="Denied" color="error" size="small" />
                    ) : (
                      <Chip label="Pending" color="warning" size="small" />
                    )}
                  </TableCell>
                  <TableCell>{r.approvedBy || '—'}</TableCell>
                  <TableCell>
                    {r.approvedAt ? new Date(r.approvedAt).toLocaleString() : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
