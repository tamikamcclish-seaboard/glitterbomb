import { useState, useMemo, useCallback } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import ToggleOnIcon from '@mui/icons-material/ToggleOn';
import ToggleOffIcon from '@mui/icons-material/ToggleOff';
import { DataGrid, StatusChip, ConfirmModal, LoadingSkeleton } from '../shared';
import { useToast } from '../shared';
import { InlineEditField } from './InlineEditField';
import { AddItemDialog, type FieldDef } from './AddItemDialog';
import {
  useAdminTasks,
  useCreateTask,
  useUpdateTask,
  useToggleTaskStatus,
} from '../../api/hooks/useAdminTasks';
import { useProjects } from '../../api/hooks/useProjects';
import type {
  ColumnDef,
  SortDirection,
  TaskItem,
  TaskCategory,
} from '../../types';

// ── Constants ──

const TASK_CATEGORIES: { value: TaskCategory; label: string }[] = [
  { value: 'Project', label: 'Project' },
  { value: 'PTO', label: 'PTO' },
  { value: 'INC', label: 'Incident' },
  { value: 'SR', label: 'Service Request' },
  { value: 'ME', label: 'Maintenance Event' },
  { value: 'AuditSOX', label: 'Audit/SOX' },
  { value: 'TrainingConference', label: 'Training/Conference' },
  { value: 'AIAutomation', label: 'AI Automation' },
  { value: 'BusinessVerticalResearch', label: 'Business Vertical Research' },
  { value: 'Other', label: 'Other' },
];

// ── Helpers ──

function categoryLabel(category: TaskCategory): string {
  return TASK_CATEGORIES.find((c) => c.value === category)?.label ?? category;
}

// ── Component ──

export function TasksTab() {
  const { data: tasks, isLoading, refetch } = useAdminTasks(true);
  const { data: projects } = useProjects();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const toggleStatus = useToggleTaskStatus();
  const { showToast } = useToast();

  // Grid state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Filter state
  const [categoryFilter, setCategoryFilter] = useState<string>('');

  // Dialog state
  const [addOpen, setAddOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<TaskItem | null>(null);

  // Build project name lookup
  const projectMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const p of projects) {
      map.set(p.id, p.name);
    }
    return map;
  }, [projects]);

  // Filter, sort, paginate client-side
  const filtered = useMemo(() => {
    if (!categoryFilter) return tasks;
    return tasks.filter((t) => t.category === categoryFilter);
  }, [tasks, categoryFilter]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      const aVal = a[sortBy as keyof TaskItem];
      const bVal = b[sortBy as keyof TaskItem];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      return 0;
    });
    return copy;
  }, [filtered, sortBy, sortDirection]);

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

  // ── Inline edit ──
  const handleInlineEdit = useCallback(
    async (task: TaskItem, newName: string) => {
      try {
        await updateTask.mutate({
          id: task.id,
          data: {
            name: newName,
            category: task.category,
            projectId: task.projectId,
          },
        });
        showToast('Task updated', 'success');
        refetch();
      } catch {
        showToast('Failed to update task', 'error');
      }
    },
    [updateTask, showToast, refetch],
  );

  // ── Add task ──
  const handleAdd = useCallback(
    async (values: Record<string, string>) => {
      try {
        await createTask.mutate({
          name: values.name ?? '',
          category: values.category as TaskCategory,
          projectId: values.projectId ? Number(values.projectId) : null,
        });
        showToast('Task created', 'success');
        setAddOpen(false);
        refetch();
      } catch {
        showToast('Failed to create task', 'error');
      }
    },
    [createTask, showToast, refetch],
  );

  // ── Toggle status ──
  const handleToggleConfirm = useCallback(async () => {
    if (!confirmTarget) return;
    try {
      await toggleStatus.mutate({
        id: confirmTarget.id,
        activate: !confirmTarget.isActive,
      });
      showToast(
        `Task ${confirmTarget.isActive ? 'deactivated' : 'activated'}`,
        'success',
      );
      refetch();
    } catch {
      showToast('Failed to update task status', 'error');
    } finally {
      setConfirmTarget(null);
    }
  }, [confirmTarget, toggleStatus, showToast, refetch]);

  // ── Add dialog fields ──
  const addFields: FieldDef[] = useMemo(
    () => [
      { name: 'name', label: 'Task Name', type: 'text', required: true },
      {
        name: 'category',
        label: 'Category',
        type: 'select',
        required: true,
        options: TASK_CATEGORIES.map((c) => ({
          value: c.value,
          label: c.label,
        })),
      },
      {
        name: 'projectId',
        label: 'Project',
        type: 'select',
        required: false,
        visible: (values: Record<string, string>) =>
          values.category === 'Project',
        options: projects.map((p) => ({
          value: String(p.id),
          label: p.name,
        })),
      },
    ],
    [projects],
  );

  // ── Column definitions ──
  const columns: ColumnDef<Record<string, unknown>>[] = useMemo(
    () => [
      {
        key: 'name',
        label: 'Task Name',
        sortable: true,
        width: '30%',
        render: (_value, row) => {
          const task = row as unknown as TaskItem;
          return (
            <InlineEditField
              value={task.name}
              onSave={(newName) => handleInlineEdit(task, newName)}
              disabled={!task.isActive}
            />
          );
        },
      },
      {
        key: 'category',
        label: 'Category',
        sortable: true,
        width: '18%',
        render: (value) => (
          <Typography variant="body2">
            {categoryLabel(value as TaskCategory)}
          </Typography>
        ),
      },
      {
        key: 'projectId',
        label: 'Project',
        width: '18%',
        render: (value) => {
          const id = value as number | null;
          return (
            <Typography variant="body2" color={id ? 'text.primary' : 'text.secondary'}>
              {id ? projectMap.get(id) ?? '—' : '—'}
            </Typography>
          );
        },
      },
      {
        key: 'isActive',
        label: 'Status',
        sortable: true,
        width: '12%',
        render: (_value, row) => {
          const task = row as unknown as TaskItem;
          return (
            <StatusChip status={task.isActive ? 'Approved' : 'Inactive'} />
          );
        },
      },
      {
        key: 'actions',
        label: 'Actions',
        width: '10%',
        render: (_value, row) => {
          const task = row as unknown as TaskItem;
          return (
            <Tooltip title={task.isActive ? 'Deactivate' : 'Activate'}>
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmTarget(task);
                }}
                color={task.isActive ? 'warning' : 'success'}
                aria-label={
                  task.isActive
                    ? `Deactivate ${task.name}`
                    : `Activate ${task.name}`
                }
              >
                {task.isActive ? <ToggleOffIcon /> : <ToggleOnIcon />}
              </IconButton>
            </Tooltip>
          );
        },
      },
    ],
    [handleInlineEdit, projectMap],
  );

  if (isLoading) {
    return <LoadingSkeleton variant="table" count={5} />;
  }

  return (
    <Box>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 2,
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography variant="h6">Tasks</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <TextField
            select
            label="Category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            size="small"
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="">All Categories</MenuItem>
            {TASK_CATEGORIES.map((c) => (
              <MenuItem key={c.value} value={c.value}>
                {c.label}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setAddOpen(true)}
          >
            Add Task
          </Button>
        </Box>
      </Box>

      {/* Grid */}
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

      {/* Add dialog */}
      <AddItemDialog
        open={addOpen}
        title="Add Task"
        fields={addFields}
        onSave={handleAdd}
        onCancel={() => setAddOpen(false)}
        saving={createTask.isLoading}
      />

      {/* Confirm deactivate/activate */}
      <ConfirmModal
        open={confirmTarget !== null}
        title={
          confirmTarget?.isActive ? 'Deactivate Task' : 'Activate Task'
        }
        message={
          confirmTarget?.isActive
            ? `Are you sure you want to deactivate "${confirmTarget?.name}"? It will no longer be available for new time entries.`
            : `Are you sure you want to activate "${confirmTarget?.name}"?`
        }
        confirmText={confirmTarget?.isActive ? 'Deactivate' : 'Activate'}
        confirmColor={confirmTarget?.isActive ? 'warning' : 'success'}
        onConfirm={handleToggleConfirm}
        onCancel={() => setConfirmTarget(null)}
      />
    </Box>
  );
}
