import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
  IconButton,
  Paper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import { projectRoleService } from '../services/projectRoleService';
import type { ProjectRoleDto } from '../services/projectRoleService';

interface FormState { name: string; description: string; }
const EMPTY: FormState = { name: '', description: '' };

export default function ProjectRolesPage() {
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectRoleDto | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectRoleDto | null>(null);

  const { data: roles = [], isLoading, error } = useQuery({
    queryKey: ['project-roles'],
    queryFn: () => projectRoleService.getProjectRoles(),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      editing
        ? projectRoleService.updateProjectRole(editing.id, { name: form.name, description: form.description || undefined })
        : projectRoleService.createProjectRole({ name: form.name, description: form.description || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['project-roles'] }); closeDialog(); },
    onError: (e: unknown) => setFormError(e instanceof Error ? e.message : 'Save failed.'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      projectRoleService.setActive(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project-roles'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectRoleService.deleteProjectRole(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['project-roles'] }); setDeleteTarget(null); },
  });

  function openCreate() { setEditing(null); setForm(EMPTY); setFormError(null); setDialogOpen(true); }
  function openEdit(r: ProjectRoleDto) { setEditing(r); setForm({ name: r.name, description: r.description ?? '' }); setFormError(null); setDialogOpen(true); }
  function closeDialog() { setDialogOpen(false); setEditing(null); setForm(EMPTY); setFormError(null); }

  if (isLoading) return <Box display='flex' justifyContent='center' py={6}><CircularProgress /></Box>;
  if (error) return <Box p={3}><Alert severity='error'>Failed to load project roles.</Alert></Box>;

  return (
    <Box sx={{ p: 3, maxWidth: 'var(--content-max-width)', mx: 'auto' }}>
      <Box display='flex' alignItems='center' justifyContent='space-between' mb={3}>
        <Typography variant='h4'>Project Roles</Typography>
        <Button variant='contained' startIcon={<AddIcon />} onClick={openCreate}>
          New Role
        </Button>
      </Box>
      <Typography variant='body2' color='text.secondary' mb={3}>
        Project roles describe what a person does on a project team (e.g. Project Manager, Developer). They are assigned when a member is added to a project.
      </Typography>

      <Paper>
        <Table size='small'>
          <TableHead>
            <TableRow>
              <TableCell>Role Name</TableCell>
              <TableCell>Description</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align='right'>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {roles.length === 0 ? (
              <TableRow><TableCell colSpan={4} align='center'>No project roles yet.</TableCell></TableRow>
            ) : roles.map(r => (
              <TableRow key={r.id} hover>
                <TableCell>{r.name}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.description ?? '—'}</TableCell>
                <TableCell>
                  <Chip label={r.isActive ? 'Active' : 'Inactive'} color={r.isActive ? 'success' : 'default'} size='small' />
                </TableCell>
                <TableCell align='right'>
                  <Tooltip title={r.isActive ? 'Deactivate' : 'Activate'}>
                    <Switch
                      checked={r.isActive}
                      size='small'
                      onChange={e => toggleMutation.mutate({ id: r.id, isActive: e.target.checked })}
                    />
                  </Tooltip>
                  <Tooltip title='Edit'>
                    <IconButton size='small' onClick={() => openEdit(r)}><EditIcon fontSize='small' /></IconButton>
                  </Tooltip>
                  <Tooltip title='Delete'>
                    <IconButton size='small' color='error' onClick={() => setDeleteTarget(r)}>
                      <DeleteIcon fontSize='small' />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      {/* Create / Edit dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth='sm' fullWidth>
        <DialogTitle>{editing ? 'Edit Project Role' : 'New Project Role'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          {formError && <Alert severity='error'>{formError}</Alert>}
          <TextField
            label='Role Name'
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            required
            fullWidth
          />
          <TextField
            label='Description'
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            multiline
            rows={2}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog}>Cancel</Button>
          <Button
            variant='contained'
            disabled={!form.name.trim() || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirm delete dialog */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth='xs' fullWidth>
        <DialogTitle>Delete Project Role</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button
            variant='contained'
            color='error'
            disabled={deleteMutation.isPending}
            onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
          >
            {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
