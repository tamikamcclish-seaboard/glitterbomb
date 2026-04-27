import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box, Typography, Button, TextField, Select, MenuItem, FormControl,
  InputLabel, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Paper, Chip, TablePagination, InputAdornment, Stack,
  IconButton, Tooltip, Skeleton,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import ToggleOnIcon from '@mui/icons-material/ToggleOn';
import ToggleOffIcon from '@mui/icons-material/ToggleOff';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { getUsers, toggleUserActive, type UserSummary } from '../../api/settings';

const ROLES = ['ADMIN', 'FINANCE', 'APPROVER', 'REQUESTOR', 'VIEWER'];

const roleChipColor: Record<string, 'error' | 'warning' | 'info' | 'success' | 'default'> = {
  ADMIN: 'error',
  FINANCE: 'warning',
  APPROVER: 'info',
  REQUESTOR: 'success',
  VIEWER: 'default',
};

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function UserListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => { document.title = 'Users — HELM'; }, []);

  const [users, setUsers] = useState<UserSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const page = parseInt(searchParams.get('page') || '1');
  const pageSize = parseInt(searchParams.get('pageSize') || '20');
  const role = searchParams.get('role') || '';
  const search = searchParams.get('search') || '';
  const isActive = searchParams.get('isActive') || '';

  const updateParam = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    if (key !== 'page') params.set('page', '1');
    setSearchParams(params);
  }, [searchParams, setSearchParams]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getUsers({
        page, pageSize,
        ...(role && { role }),
        ...(search && { search }),
        ...(isActive && { isActive }),
      });
      setUsers(result.data);
      setTotal(result.total);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, role, search, isActive]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleToggleActive = async (e: React.MouseEvent, user: UserSummary) => {
    e.stopPropagation();
    try {
      await toggleUserActive(user.id);
      fetchData();
    } catch (err) {
      console.error('Failed to toggle user active:', err);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton onClick={() => navigate('/settings')} aria-label="Back to settings">
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h4">Users</Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<PersonAddIcon />}
          onClick={() => navigate('/settings/users/new')}
        >
          New User
        </Button>
      </Box>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }} useFlexGap>
          <TextField
            size="small"
            placeholder="Search name or email…"
            value={search}
            onChange={(e) => updateParam('search', e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              },
            }}
            sx={{ minWidth: 260 }}
          />
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Role</InputLabel>
            <Select
              value={role}
              label="Role"
              onChange={(e) => updateParam('role', e.target.value)}
            >
              <MenuItem value="">All Roles</MenuItem>
              {ROLES.map((r) => (
                <MenuItem key={r} value={r}>{r}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Status</InputLabel>
            <Select
              value={isActive}
              label="Status"
              onChange={(e) => updateParam('isActive', e.target.value)}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="true">Active</MenuItem>
              <MenuItem value="false">Inactive</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Paper>

      {/* Table */}
      <TableContainer component={Paper}>
        <Table aria-label="User accounts">
          <TableHead>
            <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Segment</TableCell>
              <TableCell>Department</TableCell>
              <TableCell align="center">Active</TableCell>
              <TableCell>Last Login</TableCell>
              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <TableCell key={j}><Skeleton variant="text" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No users found</Typography>
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow
                  key={user.id}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/settings/users/${user.id}/edit`)}
                >
                  <TableCell>
                    <Typography sx={{ fontWeight: 500 }}>
                      {user.firstName} {user.lastName}
                    </Typography>
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Chip
                      label={user.role}
                      size="small"
                      color={roleChipColor[user.role] || 'default'}
                    />
                  </TableCell>
                  <TableCell>{user.segment?.name || '—'}</TableCell>
                  <TableCell>{user.department?.name || '—'}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={user.isActive ? 'Active' : 'Inactive'}
                      size="small"
                      sx={{
                        bgcolor: user.isActive ? '#D1FAE5' : '#FEE2E2',
                        color: user.isActive ? '#065F46' : '#991B1B',
                      }}
                    />
                  </TableCell>
                  <TableCell>{formatDate(user.lastLoginAt)}</TableCell>
                  <TableCell align="center">
                    <Tooltip title={user.isActive ? 'Deactivate' : 'Activate'}>
                      <IconButton
                        size="small"
                        aria-label={user.isActive ? 'Deactivate user' : 'Activate user'}
                        onClick={(e) => handleToggleActive(e, user)}
                        color={user.isActive ? 'success' : 'default'}
                      >
                        {user.isActive ? <ToggleOnIcon /> : <ToggleOffIcon />}
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={total}
          page={page - 1}
          rowsPerPage={pageSize}
          rowsPerPageOptions={[10, 20, 50]}
          onPageChange={(_, newPage) => updateParam('page', String(newPage + 1))}
          onRowsPerPageChange={(e) => {
            const params = new URLSearchParams(searchParams);
            params.set('pageSize', e.target.value);
            params.set('page', '1');
            setSearchParams(params);
          }}
        />
      </TableContainer>
    </Box>
  );
}
