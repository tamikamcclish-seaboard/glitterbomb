import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TablePagination, Select, MenuItem, FormControl,
  InputLabel, Chip, Collapse, IconButton, Stack, Skeleton,
} from '@mui/material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import { getAuditLog, type AuditEntry } from '../../api/settings';

const ACTION_OPTIONS = [
  'all', 'create', 'update', 'delete', 'submit',
  'approval_action', 'force_approve', 'toggle_active', 'close', 'invalidate',
] as const;

const ENTITY_TYPE_OPTIONS = [
  'all', 'investment', 'user', 'approval_route', 'reminder_settings',
] as const;

const ACTION_COLORS: Record<string, 'success' | 'info' | 'error' | 'secondary' | 'warning' | 'default'> = {
  create: 'success',
  update: 'info',
  delete: 'error',
  submit: 'secondary',
  approval_action: 'warning',
};

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString();
}

function JsonPreview({ json }: { json: string | null }) {
  if (!json) return <Typography variant="body2" color="text.secondary">—</Typography>;
  try {
    const parsed = JSON.parse(json);
    const pretty = JSON.stringify(parsed, null, 2);
    const truncated = pretty.length > 80 ? pretty.slice(0, 80) + '…' : pretty;
    return (
      <Typography variant="body2" component="pre" sx={{ fontFamily: 'monospace', fontSize: 12, whiteSpace: 'pre-wrap', m: 0 }}>
        {truncated}
      </Typography>
    );
  } catch {
    return <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: 12 }}>{json}</Typography>;
  }
}

function ExpandedValues({ oldValues, newValues }: { oldValues: string | null; newValues: string | null }) {
  const format = (v: string | null) => {
    if (!v) return '—';
    try { return JSON.stringify(JSON.parse(v), null, 2); } catch { return v; }
  };

  return (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ p: 2 }}>
      <Box sx={{ flex: 1 }}>
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Old Values</Typography>
        <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'grey.50', maxHeight: 300, overflow: 'auto' }}>
          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: 12, whiteSpace: 'pre-wrap', m: 0 }}>
            {format(oldValues)}
          </Typography>
        </Paper>
      </Box>
      <Box sx={{ flex: 1 }}>
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>New Values</Typography>
        <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'grey.50', maxHeight: 300, overflow: 'auto' }}>
          <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: 12, whiteSpace: 'pre-wrap', m: 0 }}>
            {format(newValues)}
          </Typography>
        </Paper>
      </Box>
    </Stack>
  );
}

function AuditRow({ entry }: { entry: AuditEntry }) {
  const [open, setOpen] = useState(false);
  const hasDetails = entry.oldValues || entry.newValues;

  return (
    <>
      <TableRow hover>
        <TableCell padding="checkbox">
          {hasDetails && (
            <IconButton size="small" aria-label={open ? 'Collapse details' : 'Expand details'} onClick={() => setOpen(!open)}>
              {open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
            </IconButton>
          )}
        </TableCell>
        <TableCell>{formatTimestamp(entry.createdAt)}</TableCell>
        <TableCell>
          {entry.user ? `${entry.user.firstName} ${entry.user.lastName}` : 'System'}
        </TableCell>
        <TableCell>
          <Chip
            label={entry.action}
            size="small"
            color={ACTION_COLORS[entry.action] ?? 'default'}
          />
        </TableCell>
        <TableCell>{entry.entityType}</TableCell>
        <TableCell>{entry.entityId ?? '—'}</TableCell>
        <TableCell>
          <JsonPreview json={entry.newValues ?? entry.oldValues} />
        </TableCell>
      </TableRow>
      {hasDetails && (
        <TableRow>
          <TableCell colSpan={7} sx={{ py: 0, borderBottom: open ? undefined : 'none' }}>
            <Collapse in={open} timeout="auto" unmountOnExit>
              <ExpandedValues oldValues={entry.oldValues} newValues={entry.newValues} />
            </Collapse>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

export default function AuditLogPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { document.title = 'Audit Log — HELM'; }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAuditLog({
        page: page + 1,
        pageSize,
        action: action || undefined,
        entityType: entityType || undefined,
      });
      setEntries(res.data);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, action, entityType]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 3 }}>
        Audit Log
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>Action</InputLabel>
          <Select
            value={action}
            label="Action"
            onChange={(e) => { setAction(e.target.value); setPage(0); }}
          >
            {ACTION_OPTIONS.map((opt) => (
              <MenuItem key={opt} value={opt === 'all' ? '' : opt}>
                {opt === 'all' ? 'All Actions' : opt}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>Entity Type</InputLabel>
          <Select
            value={entityType}
            label="Entity Type"
            onChange={(e) => { setEntityType(e.target.value); setPage(0); }}
          >
            {ENTITY_TYPE_OPTIONS.map((opt) => (
              <MenuItem key={opt} value={opt === 'all' ? '' : opt}>
                {opt === 'all' ? 'All Types' : opt}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>

      <TableContainer component={Paper}>
        <Table size="small" aria-label="Audit log entries">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox" />
              <TableCell>Timestamp</TableCell>
              <TableCell>User</TableCell>
              <TableCell>Action</TableCell>
              <TableCell>Entity Type</TableCell>
              <TableCell>Entity ID</TableCell>
              <TableCell>Details</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j}><Skeleton variant="text" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">No audit entries found.</Typography>
              </TableCell>
              </TableRow>
            ) : (
              entries.map((entry) => <AuditRow key={entry.id} entry={entry} />)
            )}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={pageSize}
          onRowsPerPageChange={(e) => { setPageSize(parseInt(e.target.value, 10)); setPage(0); }}
          rowsPerPageOptions={[10, 20, 50]}
        />
      </TableContainer>
    </Box>
  );
}
