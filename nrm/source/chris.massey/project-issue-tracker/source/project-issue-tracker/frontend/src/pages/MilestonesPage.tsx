import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  TextField,
  Typography,
} from '@mui/material';
import { useSession } from '../store/SessionContext';
import { projectService } from '../services/projectService';
import {
  milestoneService,
  type MilestoneDetail,
  type CreateMilestoneRequest,
  type UpdateMilestoneRequest,
} from '../services/milestoneService';

type MilestoneStatus = 'OnTrack' | 'AtRisk' | 'Blocked' | 'Completed';

const STATUS_CHIP_COLOR: Record<MilestoneStatus, 'success' | 'warning' | 'error' | 'default'> = {
  OnTrack: 'success',
  AtRisk: 'warning',
  Blocked: 'error',
  Completed: 'default',
};

interface FormValues {
  name: string;
  description: string;
  startDate: string;
  targetDate: string;
  predecessorMilestoneId: string;
}

const EMPTY_FORM: FormValues = {
  name: '',
  description: '',
  startDate: '',
  targetDate: '',
  predecessorMilestoneId: '',
};

function toDateInput(isoString?: string): string {
  if (!isoString) return '';
  return isoString.slice(0, 10);
}

export default function MilestonesPage() {
  const { code } = useParams<{ code: string }>();
  const { activeRole } = useSession();
  const queryClient = useQueryClient();
  const isAdmin = activeRole === 'Admin';

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<MilestoneDetail | null>(null);
  const [formValues, setFormValues] = useState<FormValues>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    severity: 'success' | 'error';
    message: string;
  }>({ open: false, severity: 'success', message: '' });

  const { data: project, isLoading: projectLoading, error: projectError } = useQuery({
    queryKey: ['project', code],
    queryFn: () => projectService.getProjectByCode(code!),
    enabled: !!code,
  });

  const { data: milestones, isLoading: milestonesLoading, error: milestonesError } = useQuery({
    queryKey: ['milestones', project?.id],
    queryFn: () => milestoneService.getByProject(project!.id),
    enabled: !!project?.id,
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateMilestoneRequest) => milestoneService.create(project!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones', project?.id] });
      setModalOpen(false);
      showSnackbar('success', 'Milestone created.');
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : 'Failed to create milestone.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateMilestoneRequest }) =>
      milestoneService.update(project!.id, id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones', project?.id] });
      setModalOpen(false);
      showSnackbar('success', 'Milestone updated.');
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : 'Failed to update milestone.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => milestoneService.delete(project!.id, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones', project?.id] });
      showSnackbar('success', 'Milestone deleted.');
    },
    onError: (err) => {
      showSnackbar('error', err instanceof Error ? err.message : 'Failed to delete milestone.');
    },
  });

  function showSnackbar(severity: 'success' | 'error', message: string) {
    setSnackbar({ open: true, severity, message });
  }

  function openCreateModal() {
    setEditingMilestone(null);
    setFormValues(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(milestone: MilestoneDetail) {
    setEditingMilestone(milestone);
    setFormValues({
      name: milestone.name,
      description: milestone.description ?? '',
      startDate: toDateInput(milestone.startDate),
      targetDate: toDateInput(milestone.targetDate),
      predecessorMilestoneId:
        milestone.predecessorMilestoneId != null
          ? String(milestone.predecessorMilestoneId)
          : '',
    });
    setFormError(null);
    setModalOpen(true);
  }

  function handleDelete(milestone: MilestoneDetail) {
    if (milestone.openLinkedIssueCount > 0) {
      showSnackbar('error', 'Cannot delete milestone with open linked issues.');
      return;
    }
    deleteMutation.mutate(milestone.id);
  }

  function handleFormChange(field: keyof FormValues, value: string) {
    setFormValues(prev => ({ ...prev, [field]: value }));
  }

  function handleFormSubmit() {
    if (!formValues.name.trim()) {
      setFormError('Name is required.');
      return;
    }
    const payload = {
      name: formValues.name.trim(),
      description: formValues.description.trim() || undefined,
      startDate: formValues.startDate || undefined,
      targetDate: formValues.targetDate || undefined,
      predecessorMilestoneId: formValues.predecessorMilestoneId
        ? parseInt(formValues.predecessorMilestoneId, 10)
        : undefined,
    };
    if (editingMilestone) {
      updateMutation.mutate({ id: editingMilestone.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  const isLoading = projectLoading || milestonesLoading;
  const error = projectError ?? milestonesError;
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const predecessorOptions = (milestones ?? []).filter(
    m => editingMilestone == null || m.id !== editingMilestone.id,
  );

  return (
    <Box sx={{ p: 3, maxWidth: 'var(--content-max-width)', mx: 'auto' }}>
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
        <Typography variant="h4">Milestones — {code}</Typography>
        {isAdmin && (
          <Button variant="contained" onClick={openCreateModal}>
            Add Milestone
          </Button>
        )}
      </Box>

      {isLoading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      )}

      {!isLoading && error && (
        <Alert severity="error">
          {error instanceof Error ? error.message : 'Failed to load milestones.'}
        </Alert>
      )}

      {!isLoading && !error && milestones && milestones.length === 0 && (
        <Alert severity="info">No milestones have been added to this project yet.</Alert>
      )}

      {!isLoading && !error && milestones && milestones.length > 0 && (
        <Grid container spacing={3}>
          {milestones.map(milestone => {
            const chipColor =
              STATUS_CHIP_COLOR[milestone.status as MilestoneStatus] ?? 'default';
            return (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={milestone.id}>
                <Card
                  variant="outlined"
                  sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}
                >
                  <CardContent sx={{ flex: 1 }}>
                    <Box
                      display="flex"
                      alignItems="flex-start"
                      justifyContent="space-between"
                      gap={1}
                      mb={1}
                    >
                      <Typography variant="h6" component="div">
                        {milestone.name}
                      </Typography>
                      <Chip
                        label={milestone.status}
                        color={chipColor}
                        size="small"
                        sx={{ flexShrink: 0 }}
                      />
                    </Box>

                    {milestone.description && (
                      <Typography variant="body2" color="text.secondary" mb={1}>
                        {milestone.description}
                      </Typography>
                    )}

                    <Typography variant="body2" color="text.secondary">
                      Open issues: <strong>{milestone.openLinkedIssueCount}</strong>
                    </Typography>

                    {milestone.startDate && (
                      <Typography variant="body2" color="text.secondary">
                        Start: {milestone.startDate.slice(0, 10)}
                      </Typography>
                    )}

                    {milestone.targetDate && (
                      <Typography variant="body2" color="text.secondary">
                        Target: {milestone.targetDate.slice(0, 10)}
                      </Typography>
                    )}

                    {milestone.predecessorMilestoneName && (
                      <Typography variant="body2" color="text.secondary">
                        Predecessor: {milestone.predecessorMilestoneName}
                      </Typography>
                    )}
                  </CardContent>

                  {isAdmin && (
                    <CardActions>
                      <Button size="small" onClick={() => openEditModal(milestone)}>
                        Edit
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        onClick={() => handleDelete(milestone)}
                        disabled={deleteMutation.isPending}
                      >
                        Delete
                      </Button>
                    </CardActions>
                  )}
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Create / Edit Modal */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingMilestone ? 'Edit Milestone' : 'Add Milestone'}</DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} pt={1}>
            {formError && <Alert severity="error">{formError}</Alert>}

            <TextField
              label="Name"
              value={formValues.name}
              onChange={e => handleFormChange('name', e.target.value)}
              required
              fullWidth
            />

            <TextField
              label="Description"
              value={formValues.description}
              onChange={e => handleFormChange('description', e.target.value)}
              multiline
              rows={3}
              fullWidth
            />

            <TextField
              label="Start Date"
              type="date"
              value={formValues.startDate}
              onChange={e => handleFormChange('startDate', e.target.value)}
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
              label="Target Date"
              type="date"
              value={formValues.targetDate}
              onChange={e => handleFormChange('targetDate', e.target.value)}
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <FormControl fullWidth>
              <InputLabel id="predecessor-label">Predecessor Milestone</InputLabel>
              <Select
                labelId="predecessor-label"
                value={formValues.predecessorMilestoneId}
                label="Predecessor Milestone"
                onChange={e => handleFormChange('predecessorMilestoneId', e.target.value)}
              >
                <MenuItem value="">
                  <em>None</em>
                </MenuItem>
                {predecessorOptions.map(m => (
                  <MenuItem key={m.id} value={String(m.id)}>
                    {m.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalOpen(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleFormSubmit} disabled={isSubmitting}>
            {isSubmitting ? (
              <CircularProgress size={20} />
            ) : editingMilestone ? (
              'Save'
            ) : (
              'Create'
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar feedback */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
