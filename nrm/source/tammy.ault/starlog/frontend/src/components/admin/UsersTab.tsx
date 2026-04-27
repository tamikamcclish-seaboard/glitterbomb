import { useState, useMemo, useCallback } from 'react';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DataGrid, ConfirmModal, LoadingSkeleton, StatusChip } from '../shared';
import { useToast } from '../shared';
import {
  useAdminUsers,
  useUpdateUserRole,
} from '../../api/hooks/useAdminUsers';
import type { ColumnDef, SortDirection, User, UserRole } from '../../types';

// ── Constants ──

const ROLE_OPTIONS: UserRole[] = ['Resource', 'Manager', 'Admin'];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// ── Component ──

export function UsersTab() {
  const { data: users, isLoading, refetch } = useAdminUsers();
  const updateRole = useUpdateUserRole();
  const { showToast } = useToast();

  // Grid state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState('displayName');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [searchQuery, setSearchQuery] = useState('');

  // Role change confirmation state
  const [roleChangeTarget, setRoleChangeTarget] = useState<{
    user: User;
    newRole: UserRole;
  } | null>(null);

  // ── Filter by search query ──
  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return users;
    const q = searchQuery.toLowerCase();
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q),
    );
  }, [users, searchQuery]);

  // ── Sort ──
  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      const aVal = a[sortBy as keyof User];
      const bVal = b[sortBy as keyof User];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      if (typeof aVal === 'boolean' && typeof bVal === 'boolean') {
        return sortDirection === 'asc'
          ? Number(aVal) - Number(bVal)
          : Number(bVal) - Number(aVal);
      }
      return 0;
    });
    return copy;
  }, [filtered, sortBy, sortDirection]);

  // ── Paginate ──
  const paginated = useMemo(
    () => sorted.slice((page - 1) * pageSize, page * pageSize),
    [sorted, page, pageSize],
  );

  const handleSortChange = useCallback(
    (key: string, direction: SortDirection) => {
      setSortBy(key);
      setSortDirection(direction);
    },
    [],
  );

  // ── Role change ──
  const handleRoleSelect = useCallback(
    (user: User, newRole: UserRole) => {
      if (newRole === user.role) return;
      setRoleChangeTarget({ user, newRole });
    },
    [],
  );

  const handleRoleConfirm = useCallback(async () => {
    if (!roleChangeTarget) return;
    try {
      await updateRole.mutate({
        id: roleChangeTarget.user.id,
        role: roleChangeTarget.newRole,
      });
      showToast(
        `${roleChangeTarget.user.displayName}'s role changed to ${roleChangeTarget.newRole}`,
        'success',
      );
      refetch();
    } catch {
      showToast('Failed to update role', 'error');
    } finally {
      setRoleChangeTarget(null);
    }
  }, [roleChangeTarget, updateRole, showToast, refetch]);

  // ── Column definitions ──
  const columns: ColumnDef<Record<string, unknown>>[] = useMemo(
    () => [
      {
        key: 'displayName',
        label: 'Name',
        sortable: true,
        width: '20%',
        render: (_value, row) => {
          const user = row as unknown as User;
          return (
            <Typography
              variant="body2"
              sx={{ opacity: user.isActive ? 1 : 0.5 }}
            >
              {user.displayName}
            </Typography>
          );
        },
      },
      {
        key: 'email',
        label: 'Email',
        sortable: true,
        width: '20%',
        render: (_value, row) => {
          const user = row as unknown as User;
          return (
            <Typography
              variant="body2"
              sx={{ opacity: user.isActive ? 1 : 0.5 }}
            >
              {user.email}
            </Typography>
          );
        },
      },
      {
        key: 'role',
        label: 'Role',
        sortable: true,
        width: '12%',
        render: (_value, row) => {
          const user = row as unknown as User;
          return (
            <Select
              value={user.role}
              onChange={(e) =>
                handleRoleSelect(user, e.target.value as UserRole)
              }
              size="small"
              variant="outlined"
              disabled={!user.isActive}
              sx={{ minWidth: 110 }}
              aria-label={`Role for ${user.displayName}`}
            >
              {ROLE_OPTIONS.map((r) => (
                <MenuItem key={r} value={r}>
                  {r}
                </MenuItem>
              ))}
            </Select>
          );
        },
      },
      {
        key: 'resourceType',
        label: 'Type',
        sortable: true,
        width: '8%',
        render: (_value, row) => {
          const user = row as unknown as User;
          return (
            <Typography
              variant="body2"
              sx={{ opacity: user.isActive ? 1 : 0.5 }}
            >
              {user.resourceType}
            </Typography>
          );
        },
      },
      {
        key: 'managerName',
        label: 'Manager',
        sortable: true,
        width: '15%',
        render: (_value, row) => {
          const user = row as unknown as User;
          return (
            <Typography
              variant="body2"
              sx={{ opacity: user.isActive ? 1 : 0.5 }}
            >
              {user.managerName ?? '—'}
            </Typography>
          );
        },
      },
      {
        key: 'isActive',
        label: 'Status',
        sortable: true,
        width: '10%',
        render: (_value, row) => {
          const user = row as unknown as User;
          return (
            <StatusChip
              status={user.isActive ? 'Active' : 'Inactive'}
            />
          );
        },
      },
      {
        key: 'updatedAt',
        label: 'Last Updated',
        sortable: true,
        width: '15%',
        render: (_value, row) => {
          const user = row as unknown as User;
          return (
            <Typography
              variant="body2"
              sx={{ opacity: user.isActive ? 1 : 0.5 }}
            >
              {formatDate(user.updatedAt)}
            </Typography>
          );
        },
      },
    ],
    [handleRoleSelect],
  );

  if (isLoading) {
    return <LoadingSkeleton variant="table" count={8} />;
  }

  return (
    <Box>
      {/* Toolbar: search */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          mb: 2,
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        <TextField
          size="small"
          placeholder="Search by name or email…"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
          sx={{ minWidth: 280 }}
          aria-label="Search users"
        />
      </Box>

      {/* Data grid */}
      <DataGrid
        columns={columns}
        data={paginated as unknown as Record<string, unknown>[]}
        totalCount={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        sortBy={sortBy}
        sortDirection={sortDirection}
        onSortChange={handleSortChange}
        loading={isLoading}
      />

      {/* Role change confirmation */}
      <ConfirmModal
        open={roleChangeTarget !== null}
        title="Change User Role"
        message={
          roleChangeTarget
            ? `Change ${roleChangeTarget.user.displayName}'s role to ${roleChangeTarget.newRole}?`
            : ''
        }
        confirmText="Change Role"
        onConfirm={handleRoleConfirm}
        onCancel={() => setRoleChangeTarget(null)}
      />
    </Box>
  );
}
