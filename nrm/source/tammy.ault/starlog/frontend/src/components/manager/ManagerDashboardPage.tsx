import { useState, useMemo } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import GroupIcon from '@mui/icons-material/Group';
import SendIcon from '@mui/icons-material/Send';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';

import {
  MetricCard,
  FilterPanel,
  DataGrid,
  StatusChip,
  LoadingSkeleton,
  EmptyState,
  useToast,
} from '../shared';
import { WeekSelector } from '../dashboard/WeekSelector';
import {
  useTeamTimeEntries,
  useTeamDashboard,
  useApproveEntry,
  useRejectEntry,
  type TeamTimeEntry,
} from '../../api/hooks/useTeamDashboard';
import type { ColumnDef, FilterConfig, SortDirection, TimeEntryStatus } from '../../types';

// ── Helpers ──

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatWeekRange(monday: Date): string {
  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4);
  const monMonth = monday.toLocaleDateString('en-US', { month: 'short' });
  const monDay = monday.getDate();
  const friMonth = friday.toLocaleDateString('en-US', { month: 'short' });
  const friDay = friday.getDate();
  const year = friday.getFullYear();
  if (monMonth === friMonth) {
    return `${monMonth} ${monDay}–${friDay}, ${year}`;
  }
  return `${monMonth} ${monDay} – ${friMonth} ${friDay}, ${year}`;
}

// ── Constants ──

const HOURS_THRESHOLD = 45;

const filterConfigs: FilterConfig[] = [
  { key: 'resourceName', label: 'Resource Name', type: 'text' },
  {
    key: 'resourceType',
    label: 'Resource Type',
    type: 'select',
    options: [
      { value: 'FTE', label: 'FTE' },
      { value: 'CNTR', label: 'Contractor' },
    ],
  },
  {
    key: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'Draft', label: 'Draft' },
      { value: 'Submitted', label: 'Submitted' },
      { value: 'Approved', label: 'Approved' },
      { value: 'None', label: 'None (Missing)' },
    ],
  },
];

// ── Component ──

export function ManagerDashboardPage() {
  const [selectedWeek, setSelectedWeek] = useState(() => getMonday(new Date()));
  const [filterValues, setFilterValues] = useState<Record<string, unknown>>({});
  const [sortBy, setSortBy] = useState<string>('displayName');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Modal state
  const [approveTarget, setApproveTarget] = useState<TeamTimeEntry | null>(null);
  const [rejectTarget, setRejectTarget] = useState<TeamTimeEntry | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Data hooks
  const {
    data: teamEntries,
    isLoading: entriesLoading,
    error: entriesError,
    refetch: refetchEntries,
  } = useTeamTimeEntries(selectedWeek);
  const {
    data: dashboard,
    isLoading: dashboardLoading,
    refetch: refetchDashboard,
  } = useTeamDashboard(selectedWeek);
  const { approve, isLoading: approving } = useApproveEntry();
  const { reject, isLoading: rejecting } = useRejectEntry();
  const { showToast } = useToast();

  // ── Client-side filtering ──

  const filteredData = useMemo(() => {
    let result = [...teamEntries];

    const nameFilter = (filterValues.resourceName as string)?.toLowerCase().trim();
    if (nameFilter) {
      result = result.filter((r) =>
        r.displayName.toLowerCase().includes(nameFilter),
      );
    }

    const typeFilter = filterValues.resourceType as string;
    if (typeFilter) {
      result = result.filter((r) => r.resourceType === typeFilter);
    }

    const statusFilter = filterValues.status as string;
    if (statusFilter) {
      result = result.filter((r) => r.status === statusFilter);
    }

    return result;
  }, [teamEntries, filterValues]);

  // ── Client-side sorting ──

  const sortedData = useMemo(() => {
    const sorted = [...filteredData];
    sorted.sort((a, b) => {
      const aVal = a[sortBy as keyof TeamTimeEntry];
      const bVal = b[sortBy as keyof TeamTimeEntry];
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return 0;
    });
    return sorted;
  }, [filteredData, sortBy, sortDirection]);

  // ── Pagination ──

  const paginatedData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, page, pageSize]);

  // ── Summary metrics ──

  const totalMembers = dashboard?.totalMembers ?? 0;
  const totalSubmitted = dashboard?.submittedCount ?? 0;
  const totalMissing = dashboard?.missingCount ?? 0;
  const totalApproved = dashboard?.approvedCount ?? 0;

  // ── Column definitions ──

  const columns: ColumnDef[] = useMemo(
    () => [
      {
        key: 'displayName',
        label: 'Resource Name',
        sortable: true,
        width: '18%',
      },
      {
        key: 'resourceType',
        label: 'Type',
        sortable: true,
        width: '8%',
      },
      {
        key: 'role',
        label: 'Role',
        sortable: true,
        width: '10%',
      },
      {
        key: 'managerName',
        label: 'Manager',
        sortable: true,
        width: '14%',
        render: (_val: unknown, row: Record<string, unknown>) =>
          (row as unknown as TeamTimeEntry).managerName ?? '—',
      },
      {
        key: 'totalHours',
        label: 'Hours',
        sortable: true,
        width: '10%',
        render: (_val: unknown, row: Record<string, unknown>) => {
          const entry = row as unknown as TeamTimeEntry;
          const isOver = entry.totalHours >= HOURS_THRESHOLD;
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Typography
                component="span"
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: isOver ? 'error.main' : 'text.primary',
                }}
              >
                {entry.totalHours}
              </Typography>
              {isOver && (
                <Tooltip title={`Hours exceed ${HOURS_THRESHOLD}h threshold`}>
                  <WarningAmberIcon
                    sx={{ fontSize: 16, color: 'error.main' }}
                    aria-label="Hours exceed threshold"
                  />
                </Tooltip>
              )}
            </Box>
          );
        },
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        width: '12%',
        render: (_val: unknown, row: Record<string, unknown>) => {
          const entry = row as unknown as TeamTimeEntry;
          if (entry.status === 'None') {
            return (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <WarningAmberIcon sx={{ fontSize: 16, color: 'warning.main' }} />
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 600, color: 'warning.dark' }}
                >
                  Missing
                </Typography>
              </Box>
            );
          }
          return <StatusChip status={entry.status as TimeEntryStatus} />;
        },
      },
      {
        key: 'actions',
        label: 'Actions: Approve/Reject',
        width: '14%',
        render: (_val: unknown, row: Record<string, unknown>) => {
          const entry = row as unknown as TeamTimeEntry;
          return (
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <Tooltip title="Approve">
                <span>
                  <IconButton
                    size="small"
                    color="success"
                    disabled={entry.status !== 'Submitted' || entry.timeEntryId == null}
                    onClick={() => setApproveTarget(entry)}
                    aria-label={`Approve ${entry.displayName}`}
                  >
                    <ThumbUpIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Reject">
                <span>
                  <IconButton
                    size="small"
                    color="error"
                    disabled={entry.status !== 'Submitted' || entry.timeEntryId == null}
                    onClick={() => {
                      setRejectTarget(entry);
                      setRejectReason('');
                    }}
                    aria-label={`Reject ${entry.displayName}`}
                  >
                    <ThumbDownIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
          );
        },
      },
    ],
    [],
  );

  // ── Handlers ──

  const handleApprove = async () => {
    if (!approveTarget) return;
    try {
      await approve(approveTarget.timeEntryId!);
      showToast(`Approved ${approveTarget.displayName}'s time entry`, 'success');
      setApproveTarget(null);
      refetchEntries();
      refetchDashboard();
    } catch {
      showToast('Failed to approve time entry', 'error');
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    try {
      await reject(rejectTarget.timeEntryId!, rejectReason || undefined);
      showToast(`Rejected ${rejectTarget.displayName}'s time entry`, 'success');
      setRejectTarget(null);
      setRejectReason('');
      refetchEntries();
      refetchDashboard();
    } catch {
      showToast('Failed to reject time entry', 'error');
    }
  };

  const handleFilterChange = (key: string, value: unknown) => {
    setFilterValues((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleFilterApply = () => {
    setPage(1);
  };

  const handleFilterClear = () => {
    setFilterValues({});
    setPage(1);
  };

  const handleSortChange = (key: string, direction: SortDirection) => {
    setSortBy(key);
    setSortDirection(direction);
  };

  // ── Error state ──

  if (entriesError) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={refetchEntries}>
              Retry
            </Button>
          }
        >
          {entriesError}
        </Alert>
      </Box>
    );
  }

  const monday = getMonday(selectedWeek);

  return (
    <Box>
      {/* Page Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 3,
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Typography
          variant="h1"
          sx={{ fontSize: '22px', fontWeight: 900, color: 'text.secondary' }}
        >
          Team Dashboard
        </Typography>
        <WeekSelector selectedWeek={selectedWeek} onWeekChange={setSelectedWeek} />
      </Box>

      {/* Summary MetricCards */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: '1fr 1fr',
            md: 'repeat(4, 1fr)',
          },
          gap: 2,
          mb: 3,
        }}
      >
        {dashboardLoading ? (
          <>
            <LoadingSkeleton variant="card" />
            <LoadingSkeleton variant="card" />
            <LoadingSkeleton variant="card" />
            <LoadingSkeleton variant="card" />
          </>
        ) : (
          <>
            <MetricCard
              value={totalMembers}
              label="Total Members"
              icon={<GroupIcon />}
            />
            <MetricCard
              value={totalSubmitted}
              label="Submitted"
              icon={<SendIcon />}
            />
            <MetricCard
              value={totalMissing}
              label="Missing"
              icon={<WarningAmberIcon />}
            />
            <MetricCard
              value={totalApproved}
              label="Approved"
              icon={<CheckCircleIcon />}
            />
          </>
        )}
      </Box>

      {/* FilterPanel */}
      <FilterPanel
        filters={filterConfigs}
        values={filterValues}
        onChange={handleFilterChange}
        onApply={handleFilterApply}
        onClear={handleFilterClear}
      />

      {/* DataGrid */}
      {entriesLoading ? (
        <LoadingSkeleton variant="table" count={10} />
      ) : teamEntries.length === 0 ? (
        <EmptyState
          icon={<GroupIcon />}
          title="No Team Members"
          description="No time entries found for your team this week."
        />
      ) : (
        <DataGrid
          columns={columns}
          data={paginatedData as unknown as Record<string, unknown>[]}
          totalCount={sortedData.length}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          sortBy={sortBy}
          sortDirection={sortDirection}
          onSortChange={handleSortChange}
          loading={false}
          rowKey="userId"
        />
      )}

      {/* Approve Dialog with backdrop blur */}
      <Dialog
        open={approveTarget !== null}
        onClose={() => setApproveTarget(null)}
        aria-labelledby="approve-modal-title"
        aria-describedby="approve-modal-description"
        maxWidth="xs"
        fullWidth
        BackdropProps={{ sx: { backdropFilter: 'blur(4px)' } }}
        PaperProps={{
          sx: {
            animation: approveTarget
              ? 'confirmModalIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
              : undefined,
            '@keyframes confirmModalIn': {
              from: { opacity: 0, transform: 'scale(0.9)' },
              to: { opacity: 1, transform: 'scale(1)' },
            },
          },
        }}
      >
        <DialogTitle id="approve-modal-title">Approve Time Entry</DialogTitle>
        <DialogContent>
          <DialogContentText id="approve-modal-description">
            Approve {approveTarget?.displayName}&apos;s time entry for week of{' '}
            {formatWeekRange(monday)}? Total: {approveTarget?.totalHours} hours
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setApproveTarget(null)}
            color="primary"
            variant="outlined"
          >
            Cancel
          </Button>
          <Button
            onClick={handleApprove}
            variant="contained"
            color="success"
            disabled={approving}
            autoFocus
          >
            {approving ? 'Approving…' : 'Approve'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject Dialog with reason field and backdrop blur */}
      <Dialog
        open={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        aria-labelledby="reject-modal-title"
        maxWidth="xs"
        fullWidth
        BackdropProps={{ sx: { backdropFilter: 'blur(4px)' } }}
        PaperProps={{
          sx: {
            animation: rejectTarget
              ? 'rejectModalIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
              : undefined,
            '@keyframes rejectModalIn': {
              from: { opacity: 0, transform: 'scale(0.9)' },
              to: { opacity: 1, transform: 'scale(1)' },
            },
          },
        }}
      >
        <DialogTitle id="reject-modal-title">Reject Time Entry</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Reject {rejectTarget?.displayName}&apos;s time entry for week of{' '}
            {formatWeekRange(monday)}? Total: {rejectTarget?.totalHours} hours
          </DialogContentText>
          <TextField
            label="Reason (optional)"
            multiline
            rows={3}
            fullWidth
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Enter reason for rejection..."
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setRejectTarget(null)}
            color="primary"
            variant="outlined"
          >
            Cancel
          </Button>
          <Button
            onClick={handleReject}
            variant="contained"
            color="error"
            disabled={rejecting}
            autoFocus
          >
            {rejecting ? 'Rejecting…' : 'Reject'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
