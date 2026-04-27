import { type ReactNode, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import {
  projectService,
  type ProjectDetail,
  type CreateProjectRequest,
  type UpdateProjectRequest,
  type ProjectMemberSummary,
} from '../../services/projectService';
import { memberService } from '../../services/memberService';
import { projectRoleService } from '../../services/projectRoleService';
import ADUserSearch from '../shared/ADUserSearch';
import { milestoneService, type MilestoneDetail } from '../../services/milestoneService';

const STATUS_OPTIONS = ['Planning', 'Active', 'OnHold', 'Completed', 'Cancelled'] as const;

interface MetadataFormValues {
  projectCode: string;
  name: string;
  description: string;
  status: string;
  startDate: string;
  targetEndDate: string;
  projectManagerUpn: string;
}

interface AddMemberFormValues {
  userUpn: string;
  displayName: string;
  projectRoleId: number | '';
}

interface MilestoneFormValues {
  name: string;
  description: string;
  startDate: string;
  targetDate: string;
  predecessorMilestoneId: number | '';
}

interface Props {
  project?: ProjectDetail;
}

interface SnackbarState {
  open: boolean;
  message: string;
  severity: 'success' | 'error';
}

function toDateInput(iso?: string): string {
  if (!iso) return '';
  return iso.substring(0, 10);
}

function TabPanel({ children, value, index }: { children: ReactNode; value: number; index: number }) {
  return (
    <Box role="tabpanel" hidden={value !== index} sx={{ pt: 3 }}>
      {value === index && children}
    </Box>
  );
}

export default function ProjectSetupForm({ project }: Props) {
  const navigate = useNavigate();
  const isEdit = !!project;

  const [tab, setTab] = useState(0);
  const [snackbar, setSnackbar] = useState<SnackbarState>({ open: false, message: '', severity: 'success' });
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ProjectMemberSummary | null>(null);
  const [editRoleId, setEditRoleId] = useState<number | ''>('');
  const [addMilestoneOpen, setAddMilestoneOpen] = useState(false);
  const [editMilestoneTarget, setEditMilestoneTarget] = useState<MilestoneDetail | null>(null);

  // --- Metadata form ---
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MetadataFormValues>({
    defaultValues: {
      projectCode: project?.projectCode ?? '',
      name: project?.name ?? '',
      description: project?.description ?? '',
      status: project?.status ?? 'Planning',
      startDate: toDateInput(project?.startDate),
      targetEndDate: toDateInput(project?.targetEndDate),
      projectManagerUpn: project?.projectManagerUpn ?? '',
    },
  });

  // --- Members query ---
  const { data: members = [], refetch: refetchMembers } = useQuery({
    queryKey: ['members', project?.id],
    queryFn: () => memberService.getMembers(project!.id),
    enabled: isEdit,
    initialData: project?.members,
  });

  // --- Project roles for the add-member dropdown ---
  const { data: projectRoles = [] } = useQuery({
    queryKey: ['project-roles', 'active'],
    queryFn: () => projectRoleService.getProjectRoles(true),
  });

  // --- Milestones query ---
  const { data: milestones = [], refetch: refetchMilestones } = useQuery({
    queryKey: ['milestones', project?.id],
    queryFn: () => milestoneService.getByProject(project!.id),
    enabled: isEdit,
  });

  // --- Milestone form ---
  const milestoneForm = useForm<MilestoneFormValues>({
    defaultValues: { name: '', description: '', startDate: '', targetDate: '', predecessorMilestoneId: '' },
  });

  // --- Add member form ---
  const addMemberForm = useForm<AddMemberFormValues>({
    defaultValues: { userUpn: '', displayName: '', projectRoleId: '' },
  });

  // --- Metadata submit ---
  const onSubmit = async (values: MetadataFormValues) => {
    try {
      if (isEdit) {
        const updatePayload: UpdateProjectRequest = {
          name: values.name,
          description: values.description || undefined,
          status: values.status,
          startDate: values.startDate || undefined,
          targetEndDate: values.targetEndDate || undefined,
          projectManagerUpn: values.projectManagerUpn || undefined,
        };
        await projectService.updateProject(project!.id, updatePayload);
      } else {
        const createPayload: CreateProjectRequest = {
          projectCode: values.projectCode,
          name: values.name,
          description: values.description || undefined,
          status: values.status,
          startDate: values.startDate || undefined,
          targetEndDate: values.targetEndDate || undefined,
          projectManagerUpn: values.projectManagerUpn || undefined,
        };
        await projectService.createProject(createPayload);
      }
      navigate('/projects');
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Failed to save project.',
        severity: 'error',
      });
    }
  };

  // --- Remove member ---
  const removeMemberMutation = useMutation({
    mutationFn: ({ memberId }: { memberId: number }) =>
      memberService.removeMember(project!.id, memberId),
    onSuccess: () => void refetchMembers(),
    onError: () =>
      setSnackbar({ open: true, message: 'Failed to remove member.', severity: 'error' }),
  });

  // --- Add member ---
  const addMemberMutation = useMutation({
    mutationFn: (data: AddMemberFormValues) =>
      memberService.addMember(project!.id, {
        userUpn: data.userUpn,
        displayName: data.displayName,
        role: 'Member',
        projectRoleIds: data.projectRoleId !== '' ? [data.projectRoleId] : [],
      }),
    onSuccess: () => {
      setAddMemberOpen(false);
      addMemberForm.reset();
      void refetchMembers();
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error
        ?? 'Failed to add member.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    },
  });

  const closeSnackbar = () => setSnackbar(s => ({ ...s, open: false }));
  // --- Edit member ---
  const updateMemberMutation = useMutation({
    mutationFn: () =>
      memberService.updateMember(project!.id, editTarget!.id, {
        role: 'Member',
        projectRoleIds: editRoleId !== '' ? [editRoleId] : [],
      }),
    onSuccess: () => {
      setEditTarget(null);
      void refetchMembers();
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error
        ?? 'Failed to update member.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    },
  });

  function openEdit(m: ProjectMemberSummary) {
    const firstRoleName = m.projectRoles?.[0];
    const matched = firstRoleName ? projectRoles.find(r => r.name === firstRoleName) : undefined;
    setEditRoleId(matched?.id ?? '');
    setEditTarget(m);
  }
  // --- Milestone mutations ---
  const createMilestoneMutation = useMutation({
    mutationFn: (data: MilestoneFormValues) =>
      milestoneService.create(project!.id, {
        name: data.name,
        description: data.description || undefined,
        startDate: data.startDate || undefined,
        targetDate: data.targetDate || undefined,
        predecessorMilestoneId: data.predecessorMilestoneId !== '' ? (data.predecessorMilestoneId as number) : undefined,
      }),
    onSuccess: () => {
      setAddMilestoneOpen(false);
      milestoneForm.reset();
      void refetchMilestones();
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to create milestone.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    },
  });

  const updateMilestoneMutation = useMutation({
    mutationFn: (data: MilestoneFormValues) =>
      milestoneService.update(project!.id, editMilestoneTarget!.id, {
        name: data.name,
        description: data.description || undefined,
        startDate: data.startDate || undefined,
        targetDate: data.targetDate || undefined,
        predecessorMilestoneId: data.predecessorMilestoneId !== '' ? (data.predecessorMilestoneId as number) : undefined,
      }),
    onSuccess: () => {
      setEditMilestoneTarget(null);
      milestoneForm.reset();
      void refetchMilestones();
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to update milestone.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    },
  });

  const deleteMilestoneMutation = useMutation({
    mutationFn: (milestoneId: number) => milestoneService.delete(project!.id, milestoneId),
    onSuccess: () => void refetchMilestones(),
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to delete milestone.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    },
  });

  function openEditMilestone(m: MilestoneDetail) {
    milestoneForm.reset({
      name: m.name,
      description: m.description ?? '',
      startDate: m.startDate ? m.startDate.substring(0, 10) : '',
      targetDate: m.targetDate ? m.targetDate.substring(0, 10) : '',
      predecessorMilestoneId: m.predecessorMilestoneId ?? '',
    });
    setEditMilestoneTarget(m);
  }

  return (
    <Box>
      <Tabs value={tab} onChange={(_, v: number) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Metadata" id="tab-0" aria-controls="tabpanel-0" />
        <Tab label="Members" id="tab-1" aria-controls="tabpanel-1" />
        <Tab label="Milestones" id="tab-2" aria-controls="tabpanel-2" />
      </Tabs>

      {/* â”€â”€ Tab 0 â€” Metadata â”€â”€ */}
      <TabPanel value={tab} index={0}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 600 }}>
            <Controller
              name="projectCode"
              control={control}
              rules={{ required: 'Project code is required' }}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Project Code"
                  required
                  disabled={isEdit}
                  error={!!errors.projectCode}
                  helperText={errors.projectCode?.message}
                />
              )}
            />

            <Controller
              name="name"
              control={control}
              rules={{ required: 'Name is required' }}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Name"
                  required
                  error={!!errors.name}
                  helperText={errors.name?.message}
                />
              )}
            />

            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <TextField {...field} label="Description" multiline rows={3} />
              )}
            />

            <Controller
              name="status"
              control={control}
              rules={{ required: 'Status is required' }}
              render={({ field }) => (
                <FormControl required error={!!errors.status}>
                  <InputLabel id="status-label">Status</InputLabel>
                  <Select {...field} labelId="status-label" label="Status">
                    {STATUS_OPTIONS.map(s => (
                      <MenuItem key={s} value={s}>{s}</MenuItem>
                    ))}
                  </Select>
                  {errors.status && <FormHelperText>{errors.status.message}</FormHelperText>}
                </FormControl>
              )}
            />

            <Controller
              name="startDate"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Start Date"
                  type="date"
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              )}
            />

            <Controller
              name="targetEndDate"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Target End Date"
                  type="date"
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              )}
            />

            <Controller
              name="projectManagerUpn"
              control={control}
              render={({ field }) => (
                <ADUserSearch
                  value={field.value ?? ''}
                  onChange={(upn) => field.onChange(upn)}
                  label="Project Manager"
                />
              )}
            />

            <Box display="flex" gap={2} mt={1}>
              <Button type="submit" variant="contained" disabled={isSubmitting}>
                {isSubmitting ? (
                  <CircularProgress size={20} color="inherit" />
                ) : isEdit ? (
                  'Save Changes'
                ) : (
                  'Create Project'
                )}
              </Button>
              <Button variant="outlined" onClick={() => navigate('/projects')}>
                Cancel
              </Button>
            </Box>
          </Box>
        </form>
      </TabPanel>

      {/* â”€â”€ Tab 1 â€” Members â”€â”€ */}
      <TabPanel value={tab} index={1}>
        {!isEdit ? (
          <Alert severity="info">Save the project first to manage members.</Alert>
        ) : (
          <>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6">Members</Typography>
              <Button
                variant="outlined"
                startIcon={<PersonAddIcon />}
                onClick={() => setAddMemberOpen(true)}
              >
                Add Member
              </Button>
            </Box>

            <TableContainer component={Paper}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>UPN</TableCell>
                    <TableCell>Project Role(s)</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {members.map(m => (
                    <TableRow key={m.id}>
                      <TableCell>{m.displayName}</TableCell>
                      <TableCell>{m.userUpn}</TableCell>
                      <TableCell>{m.projectRoles?.length ? m.projectRoles.join(', ') : <em style={{ color: '#999' }}>None assigned</em>}</TableCell>
                      <TableCell>
                        <Chip
                          label={m.isActive ? 'Active' : 'Inactive'}
                          color={m.isActive ? 'success' : 'default'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          aria-label={`Edit ${m.displayName}`}
                          onClick={() => openEdit(m)}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          aria-label={`Remove ${m.displayName}`}
                          onClick={() => removeMemberMutation.mutate({ memberId: m.id })}
                          disabled={removeMemberMutation.isPending}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                  {members.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">No members yet.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </TabPanel>

      {/* â”€â”€ Tab 2 â€” Milestones â”€â”€ */}
      <TabPanel value={tab} index={2}>
        {!isEdit ? (
          <Alert severity="info">Save the project first to manage milestones.</Alert>
        ) : (
          <>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6">Milestones</Typography>
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={() => { milestoneForm.reset(); setAddMilestoneOpen(true); }}
              >
                Add Milestone
              </Button>
            </Box>
            <TableContainer component={Paper}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Start</TableCell>
                    <TableCell>Target</TableCell>
                    <TableCell>Open Issues</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {milestones.map(ms => (
                    <TableRow key={ms.id}>
                      <TableCell>{ms.name}</TableCell>
                      <TableCell>
                        <Chip
                          label={ms.status}
                          color={ms.status === 'OnTrack' ? 'success' : ms.status === 'AtRisk' ? 'warning' : 'error'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>{ms.startDate ? new Date(ms.startDate).toLocaleDateString() : 'â€”'}</TableCell>
                      <TableCell>{ms.targetDate ? new Date(ms.targetDate).toLocaleDateString() : 'â€”'}</TableCell>
                      <TableCell>{ms.openLinkedIssueCount}</TableCell>
                      <TableCell align="right">
                        <IconButton size="small" aria-label={`Edit ${ms.name}`} onClick={() => openEditMilestone(ms)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" aria-label={`Delete ${ms.name}`} onClick={() => deleteMilestoneMutation.mutate(ms.id)} disabled={deleteMilestoneMutation.isPending}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                  {milestones.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center">No milestones yet.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </TabPanel>

      {/* â”€â”€ Add / Edit Milestone Dialog â”€â”€ */}
      <Dialog
        open={addMilestoneOpen || !!editMilestoneTarget}
        onClose={() => { setAddMilestoneOpen(false); setEditMilestoneTarget(null); milestoneForm.reset(); }}
        fullWidth maxWidth="sm"
      >
        <DialogTitle>{editMilestoneTarget ? 'Edit Milestone' : 'Add Milestone'}</DialogTitle>
        <form
          onSubmit={milestoneForm.handleSubmit(data =>
            editMilestoneTarget ? updateMilestoneMutation.mutate(data) : createMilestoneMutation.mutate(data)
          )}
          noValidate
        >
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <Controller
              name="name"
              control={milestoneForm.control}
              rules={{ required: 'Name is required' }}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Name"
                  required
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
            />
            <Controller
              name="description"
              control={milestoneForm.control}
              render={({ field }) => (
                <TextField {...field} label="Description" multiline rows={2} />
              )}
            />
            <Controller
              name="startDate"
              control={milestoneForm.control}
              render={({ field }) => (
                <TextField {...field} label="Start Date" type="date" slotProps={{ inputLabel: { shrink: true } }} />
              )}
            />
            <Controller
              name="targetDate"
              control={milestoneForm.control}
              render={({ field }) => (
                <TextField {...field} label="Target Date" type="date" slotProps={{ inputLabel: { shrink: true } }} />
              )}
            />
            <Controller
              name="predecessorMilestoneId"
              control={milestoneForm.control}
              render={({ field }) => (
                <FormControl>
                  <InputLabel id="pred-ms-label">Predecessor Milestone</InputLabel>
                  <Select {...field} labelId="pred-ms-label" label="Predecessor Milestone">
                    <MenuItem value=""><em>None</em></MenuItem>
                    {milestones
                      .filter(ms => !editMilestoneTarget || ms.id !== editMilestoneTarget.id)
                      .map(ms => (
                        <MenuItem key={ms.id} value={ms.id}>{ms.name}</MenuItem>
                      ))}
                  </Select>
                </FormControl>
              )}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => { setAddMilestoneOpen(false); setEditMilestoneTarget(null); milestoneForm.reset(); }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={createMilestoneMutation.isPending || updateMilestoneMutation.isPending}
            >
              {(createMilestoneMutation.isPending || updateMilestoneMutation.isPending)
                ? <CircularProgress size={20} color="inherit" />
                : editMilestoneTarget ? 'Save' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
      {/* â”€â”€ Add Member Dialog â”€â”€ */}
      <Dialog open={addMemberOpen} onClose={() => { setAddMemberOpen(false); addMemberForm.reset(); }} fullWidth maxWidth="sm">
        <DialogTitle>Add Member</DialogTitle>
        <form onSubmit={addMemberForm.handleSubmit(data => addMemberMutation.mutate(data))} noValidate>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <Controller
              name="userUpn"
              control={addMemberForm.control}
              rules={{ required: 'User is required' }}
              render={({ field, fieldState }) => (
                <ADUserSearch
                  value={field.value}
                  onChange={(upn, displayName) => {
                    field.onChange(upn);
                    addMemberForm.setValue('displayName', displayName);
                  }}
                  label="Search User"
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
            />
            <Controller
              name="projectRoleId"
              control={addMemberForm.control}
              render={({ field, fieldState }) => (
                <FormControl error={!!fieldState.error}>
                  <InputLabel id="proj-role-label">Project Role</InputLabel>
                  <Select
                    {...field}
                    labelId="proj-role-label"
                    label="Project Role"
                    value={field.value}
                  >
                    <MenuItem value=""><em>None</em></MenuItem>
                    {projectRoles.map(r => (
                      <MenuItem key={r.id} value={r.id}>{r.name}</MenuItem>
                    ))}
                  </Select>
                  {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
                </FormControl>
              )}
            />
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setAddMemberOpen(false);
                addMemberForm.reset();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={addMemberMutation.isPending || !addMemberForm.watch('userUpn')}>
              {addMemberMutation.isPending ? <CircularProgress size={20} color="inherit" /> : 'Add'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* â”€â”€ Edit Member Dialog â”€â”€ */}
      <Dialog open={!!editTarget} onClose={() => setEditTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle>Edit Member Role</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Typography variant="body2" color="text.secondary" mb={2}>
            {editTarget?.displayName} ({editTarget?.userUpn})
          </Typography>
          <FormControl fullWidth>
            <InputLabel id="edit-role-label">Project Role</InputLabel>
            <Select
              labelId="edit-role-label"
              label="Project Role"
              value={editRoleId}
              onChange={e => setEditRoleId(e.target.value as number | '')}
            >
              <MenuItem value=""><em>None</em></MenuItem>
              {projectRoles.map(r => (
                <MenuItem key={r.id} value={r.id}>{r.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditTarget(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={updateMemberMutation.isPending}
            onClick={() => updateMemberMutation.mutate()}
          >
            {updateMemberMutation.isPending ? <CircularProgress size={20} color="inherit" /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
      {/* â”€â”€ Snackbar â”€â”€ */}
      <Snackbar open={snackbar.open} autoHideDuration={5000} onClose={closeSnackbar}>
        <Alert severity={snackbar.severity} onClose={closeSnackbar} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
