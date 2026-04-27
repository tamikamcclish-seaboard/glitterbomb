import { useState, useMemo, useCallback } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import ClearIcon from '@mui/icons-material/Clear';
import SaveIcon from '@mui/icons-material/Save';
import { DataGrid, LoadingSkeleton } from '../shared';
import { useToast } from '../shared';
import {
  useAdminUsers,
  useUpdateUserManager,
} from '../../api/hooks/useAdminUsers';
import type { ColumnDef, SortDirection, User } from '../../types';

// ── Pending override tracker ──

interface PendingOverride {
  managerId: number | null;
  managerName: string | null;
}

// ── Component ──

export function ManagerAssignmentsTab() {
  const { data: users, isLoading, refetch } = useAdminUsers();
  const updateManager = useUpdateUserManager();
  const { showToast } = useToast();

  // Grid state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState('displayName');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [searchQuery, setSearchQuery] = useState('');

  // Track pending (unsaved) manager overrides per user id
  const [pendingOverrides, setPendingOverrides] = useState<
    Record<number, PendingOverride>
  >({});

  // ── Derived data ──

  // Manager options: active users with Manager or Admin role
  const managerOptions = useMemo(
    () =>
      users
        .filter((u) => u.isActive && (u.role === 'Manager' || u.role === 'Admin'))
        .sort((a, b) => a.displayName.localeCompare(b.displayName)),
    [users],
  );

  // Active users only for this tab
  const activeUsers = useMemo(
    () => users.filter((u) => u.isActive),
    [users],
  );

  // Filter
  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return activeUsers;
    const q = searchQuery.toLowerCase();
    return activeUsers.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        (u.managerName?.toLowerCase().includes(q) ?? false),
    );
  }, [activeUsers, searchQuery]);

  // Sort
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
      return 0;
    });
    return copy;
  }, [filtered, sortBy, sortDirection]);

  // Paginate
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

  // ── Override management ──

  const handleOverrideChange = useCallback(
    (userId: number, manager: User | null) => {
      setPendingOverrides((prev) => ({
        ...prev,
        [userId]: {
          managerId: manager?.id ?? null,
          managerName: manager?.displayName ?? null,
        },
      }));
    },
    [],
  );

  const handleSave = useCallback(
    async (user: User) => {
      const override = pendingOverrides[user.id];
      if (!override) return;
      try {
        await updateManager.mutate({
          id: user.id,
          managerId: override.managerId,
        });
        showToast(
          `Manager for ${user.displayName} updated to ${override.managerName ?? 'none'}`,
          'success',
        );
        // Clear pending override for this user
        setPendingOverrides((prev) => {
          const next = { ...prev };
          delete next[user.id];
          return next;
        });
        refetch();
      } catch {
        showToast('Failed to update manager assignment', 'error');
      }
    },
    [pendingOverrides, updateManager, showToast, refetch],
  );

  const handleClear = useCallback(
    async (user: User) => {
      try {
        await updateManager.mutate({ id: user.id, managerId: null });
        showToast(
          `Manager override cleared for ${user.displayName}`,
          'success',
        );
        // Clear any pending override
        setPendingOverrides((prev) => {
          const next = { ...prev };
          delete next[user.id];
          return next;
        });
        refetch();
      } catch {
        showToast('Failed to clear manager override', 'error');
      }
    },
    [updateManager, showToast, refetch],
  );

  // ── Column definitions ──
  const columns: ColumnDef<Record<string, unknown>>[] = useMemo(
    () => [
      {
        key: 'displayName',
        label: 'Resource Name',
        sortable: true,
        width: '22%',
        render: (_value, row) => {
          const user = row as unknown as User;
          return <Typography variant="body2">{user.displayName}</Typography>;
        },
      },
      {
        key: 'managerName',
        label: 'Current Manager',
        sortable: true,
        width: '20%',
        render: (_value, row) => {
          const user = row as unknown as User;
          return (
            <Typography variant="body2">
              {user.managerName ?? '—'}
            </Typography>
          );
        },
      },
      {
        key: 'overrideManager',
        label: 'Override Manager',
        width: '30%',
        render: (_value, row) => {
          const user = row as unknown as User;
          const pending = pendingOverrides[user.id];
          // Current effective value for the autocomplete
          const currentManager = pending
            ? managerOptions.find((m) => m.id === pending.managerId) ?? null
            : managerOptions.find((m) => m.id === user.managerId) ?? null;

          return (
            <Autocomplete
              size="small"
              options={managerOptions}
              getOptionLabel={(option) => option.displayName}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              value={currentManager}
              onChange={(_e, newValue) =>
                handleOverrideChange(user.id, newValue)
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder="Select manager…"
                  aria-label={`Override manager for ${user.displayName}`}
                />
              )}
              sx={{ minWidth: 200 }}
            />
          );
        },
      },
      {
        key: 'actions',
        label: 'Actions',
        width: '15%',
        render: (_value, row) => {
          const user = row as unknown as User;
          const hasPending = user.id in pendingOverrides;
          return (
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <Tooltip title="Save override">
                <span>
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() => handleSave(user)}
                    disabled={!hasPending || updateManager.isLoading}
                    aria-label={`Save manager override for ${user.displayName}`}
                  >
                    <SaveIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Clear override (revert to AD)">
                <span>
                  <IconButton
                    size="small"
                    color="warning"
                    onClick={() => handleClear(user)}
                    disabled={
                      user.managerId === null || updateManager.isLoading
                    }
                    aria-label={`Clear manager override for ${user.displayName}`}
                  >
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
          );
        },
      },
    ],
    [
      managerOptions,
      pendingOverrides,
      handleOverrideChange,
      handleSave,
      handleClear,
      updateManager.isLoading,
    ],
  );

  if (isLoading) {
    return <LoadingSkeleton variant="table" count={8} />;
  }

  return (
    <Box>
      {/* Search */}
      <Box sx={{ mb: 2 }}>
        <TextField
          size="small"
          placeholder="Filter by name or manager…"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
          sx={{ minWidth: 280 }}
          aria-label="Filter manager assignments"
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
    </Box>
  );
}
