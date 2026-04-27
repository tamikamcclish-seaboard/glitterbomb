import { useState, useMemo, useCallback } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import ToggleOnIcon from '@mui/icons-material/ToggleOn';
import ToggleOffIcon from '@mui/icons-material/ToggleOff';
import { DataGrid, StatusChip, ConfirmModal, LoadingSkeleton } from '../shared';
import { useToast } from '../shared';
import { InlineEditField } from './InlineEditField';
import { AddItemDialog } from './AddItemDialog';
import {
  useAdminProjects,
  useCreateProject,
  useUpdateProject,
  useToggleProjectStatus,
} from '../../api/hooks/useAdminProjects';
import type { ColumnDef, SortDirection, Project } from '../../types';

// ── Helpers ──

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// ── Component ──

export function ProjectsTab() {
  const { data: projects, isLoading, refetch } = useAdminProjects(true);
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const toggleStatus = useToggleProjectStatus();
  const { showToast } = useToast();

  // Grid state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Dialog state
  const [addOpen, setAddOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<Project | null>(null);

  // Sort and paginate client-side
  const sorted = useMemo(() => {
    const copy = [...projects];
    copy.sort((a, b) => {
      const aVal = a[sortBy as keyof Project];
      const bVal = b[sortBy as keyof Project];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      return 0;
    });
    return copy;
  }, [projects, sortBy, sortDirection]);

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
    async (project: Project, newName: string) => {
      try {
        await updateProject.mutate({
          id: project.id,
          data: { name: newName, allocatedHours: project.allocatedHours },
        });
        showToast('Project updated', 'success');
        refetch();
      } catch {
        showToast('Failed to update project', 'error');
      }
    },
    [updateProject, showToast, refetch],
  );

  // ── Add project ──
  const handleAdd = useCallback(
    async (values: Record<string, string>) => {
      try {
        await createProject.mutate({
          name: values.name ?? '',
          allocatedHours: values.allocatedHours ? parseFloat(values.allocatedHours) : null,
        });
        showToast('Project created', 'success');
        setAddOpen(false);
        refetch();
      } catch {
        showToast('Failed to create project', 'error');
      }
    },
    [createProject, showToast, refetch],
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
        `Project ${confirmTarget.isActive ? 'deactivated' : 'activated'}`,
        'success',
      );
      refetch();
    } catch {
      showToast('Failed to update project status', 'error');
    } finally {
      setConfirmTarget(null);
    }
  }, [confirmTarget, toggleStatus, showToast, refetch]);

  // ── Column definitions ──
  const columns: ColumnDef<Record<string, unknown>>[] = useMemo(
    () => [
      {
        key: 'name',
        label: 'Project Name',
        sortable: true,
        width: '25%',
        render: (_value, row) => {
          const project = row as unknown as Project;
          return (
            <InlineEditField
              value={project.name}
              onSave={(newName) => handleInlineEdit(project, newName)}
              disabled={!project.isActive}
            />
          );
        },
      },
      {
        key: 'allocatedHours',
        label: 'Allocated',
        sortable: true,
        width: '10%',
        render: (_value, row) => {
          const project = row as unknown as Project;
          return (
            <InlineEditField
              value={project.allocatedHours != null ? project.allocatedHours.toString() : ''}
              onSave={async (newVal) => {
                try {
                  await updateProject.mutate({
                    id: project.id,
                    data: { name: project.name, allocatedHours: newVal ? parseFloat(newVal) : null },
                  });
                  showToast('Allocated hours updated', 'success');
                  refetch();
                } catch {
                  showToast('Failed to update allocated hours', 'error');
                }
              }}
              disabled={!project.isActive}
            />
          );
        },
      },
      {
        key: 'actualHours',
        label: 'Actual',
        sortable: true,
        width: '10%',
        render: (_value, row) => {
          const project = row as unknown as Project;
          return (
            <Typography variant="body2">{project.actualHours.toFixed(1)}</Typography>
          );
        },
      },
      {
        key: 'remainingHours',
        label: 'Remaining',
        sortable: true,
        width: '10%',
        render: (_value, row) => {
          const project = row as unknown as Project;
          if (project.remainingHours == null) {
            return <Typography variant="body2">—</Typography>;
          }
          return (
            <Typography
              variant="body2"
              sx={{ color: project.remainingHours < 0 ? 'error.main' : 'text.primary', fontWeight: project.remainingHours < 0 ? 600 : 400 }}
            >
              {project.remainingHours.toFixed(1)}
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
          const project = row as unknown as Project;
          return (
            <StatusChip status={project.isActive ? 'Approved' : 'Inactive'} />
          );
        },
      },
      {
        key: 'createdAt',
        label: 'Created',
        sortable: true,
        width: '10%',
        render: (value) => (
          <Typography variant="body2">{formatDate(value as string)}</Typography>
        ),
      },
      {
        key: 'actions',
        label: 'Actions',
        width: '10%',
        render: (_value, row) => {
          const project = row as unknown as Project;
          return (
            <Tooltip
              title={project.isActive ? 'Deactivate' : 'Activate'}
            >
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmTarget(project);
                }}
                color={project.isActive ? 'warning' : 'success'}
                aria-label={
                  project.isActive
                    ? `Deactivate ${project.name}`
                    : `Activate ${project.name}`
                }
              >
                {project.isActive ? (
                  <ToggleOffIcon />
                ) : (
                  <ToggleOnIcon />
                )}
              </IconButton>
            </Tooltip>
          );
        },
      },
    ],
    [handleInlineEdit, updateProject, showToast, refetch],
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
        }}
      >
        <Typography variant="h6">Projects</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setAddOpen(true)}
        >
          Add Project
        </Button>
      </Box>

      {/* Grid */}
      <DataGrid
        columns={columns}
        data={paginated as unknown as Record<string, unknown>[]}
        totalCount={projects.length}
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
        title="Add Project"
        fields={[
          { name: 'name', label: 'Project Name', type: 'text', required: true },
          { name: 'allocatedHours', label: 'Allocated Hours', type: 'text', required: false },
        ]}
        onSave={handleAdd}
        onCancel={() => setAddOpen(false)}
        saving={createProject.isLoading}
      />

      {/* Confirm deactivate/activate */}
      <ConfirmModal
        open={confirmTarget !== null}
        title={
          confirmTarget?.isActive ? 'Deactivate Project' : 'Activate Project'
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
