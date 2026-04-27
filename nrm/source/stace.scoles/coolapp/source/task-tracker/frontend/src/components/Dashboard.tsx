import { useState, useCallback } from 'react';
import { Box, CircularProgress, Typography, Alert, Fab } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import InboxIcon from '@mui/icons-material/Inbox';
import type { AlertColor } from '@mui/material';
import { useTasks } from '../hooks/useTasks';
import SummaryCards from './SummaryCards';
import FilterBar from './FilterBar';
import TaskCard from './TaskCard';
import Toast from './Toast';
import CreateTaskModal from './CreateTaskModal';
import TaskDetailModal from './TaskDetailModal';
import DeleteConfirmDialog from './DeleteConfirmDialog';
import type { Task } from '../types/task';

interface ToastState {
  open: boolean;
  message: string;
  severity: AlertColor;
}

export default function Dashboard() {
  const {
    tasks,
    summary,
    users,
    loading,
    error,
    filters,
    setFilters,
    createTask,
    updateTask,
    changeStatus,
    deleteTask,
  } = useTasks();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [toast, setToast] = useState<ToastState>({
    open: false,
    message: '',
    severity: 'success',
  });

  const showToast = useCallback((message: string, severity: AlertColor) => {
    setToast({ open: true, message, severity });
  }, []);

  // --- Task Card click ---
  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setDetailModalOpen(true);
  };

  // --- Create ---
  const handleCreated = async (input: Parameters<typeof createTask>[0]) => {
    try {
      const created = await createTask(input);
      showToast('Task created', 'success');
      return created;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create task', 'error');
      throw err; // propagate so modal knows it failed
    }
  };

  // --- Update ---
  const handleUpdated = async (id: number, input: Parameters<typeof updateTask>[1]) => {
    try {
      const updated = await updateTask(id, input);
      showToast('Task updated', 'success');
      return updated;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update task', 'error');
      throw err;
    }
  };

  // --- Status change ---
  const handleStatusChange = async (id: number, status: string) => {
    try {
      const updated = await changeStatus(id, status);
      showToast(`Status changed to ${status}`, 'success');
      return updated;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to change status', 'error');
      throw err;
    }
  };

  // --- Delete flow ---
  const handleDeleteRequest = (task: Task) => {
    setSelectedTask(task);
    setDetailModalOpen(false);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedTask) return;
    try {
      await deleteTask(selectedTask.id);
      showToast('Task deleted', 'success');
      setDeleteDialogOpen(false);
      setSelectedTask(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete task', 'error');
      throw err;
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress aria-label="Loading tasks" />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      <SummaryCards summary={summary} />
      <FilterBar filters={filters} onFiltersChange={setFilters} users={users} />

      {tasks.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}>
          <InboxIcon sx={{ fontSize: 64, mb: 1, opacity: 0.4 }} />
          <Typography variant="h6">No tasks found</Typography>
          <Typography variant="body2">
            Create a task or adjust your filters to see results.
          </Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} onClick={handleTaskClick} />
          ))}
        </Box>
      )}

      {/* New Task FAB */}
      <Fab
        color="primary"
        aria-label="Create new task"
        onClick={() => setCreateModalOpen(true)}
        sx={{ position: 'fixed', bottom: 32, right: 32 }}
      >
        <AddIcon />
      </Fab>

      {/* Modals */}
      <CreateTaskModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        users={users}
        onCreated={handleCreated}
      />

      <TaskDetailModal
        open={detailModalOpen}
        task={selectedTask}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedTask(null);
        }}
        users={users}
        onUpdated={handleUpdated}
        onStatusChange={handleStatusChange}
        onDelete={handleDeleteRequest}
      />

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        task={selectedTask}
        onClose={() => {
          setDeleteDialogOpen(false);
          setSelectedTask(null);
        }}
        onConfirm={handleDeleteConfirm}
      />

      <Toast
        open={toast.open}
        message={toast.message}
        severity={toast.severity}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </Box>
  );
}
