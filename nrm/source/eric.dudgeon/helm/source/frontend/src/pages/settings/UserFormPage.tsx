import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, TextField, Select, MenuItem, FormControl,
  InputLabel, FormControlLabel, Switch, Paper, Button, Grid,
  Alert, Checkbox, ListItemText, OutlinedInput, IconButton,
  CircularProgress,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { getUser, createUser, updateUser, type UserFormData, type UserDetail } from '../../api/settings';
import { getSegments, getDepartments, type SegmentOption, type DepartmentOption } from '../../api/investments';

const ROLES = ['ADMIN', 'FINANCE', 'APPROVER', 'REQUESTOR', 'VIEWER'] as const;

export default function UserFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = id !== undefined && id !== 'new';

  useEffect(() => {
    document.title = isEdit ? 'Edit User — HELM' : 'New User — HELM';
  }, [isEdit]);

  const [form, setForm] = useState<UserFormData>({
    email: '',
    firstName: '',
    lastName: '',
    title: '',
    role: 'REQUESTOR',
    segmentId: undefined,
    departmentId: undefined,
    isActive: true,
    visibleSegmentIds: [],
  });

  const [segments, setSegments] = useState<SegmentOption[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load segments + departments
  useEffect(() => {
    Promise.all([getSegments(), getDepartments()]).then(([segs, deps]) => {
      setSegments(segs);
      setDepartments(deps);
    });
  }, []);

  // Load existing user for edit
  useEffect(() => {
    if (!isEdit) return;
    setLoading(true);
    getUser(Number(id))
      .then((user: UserDetail) => {
        setForm({
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          title: user.title || '',
          role: user.role,
          segmentId: user.segment?.id,
          departmentId: user.department?.id,
          isActive: user.isActive,
          visibleSegmentIds: user.visibleSegments.map((vs) => vs.segmentId),
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleTextChange = (field: keyof UserFormData) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSelectChange = (field: keyof UserFormData) => (e: SelectChangeEvent) => {
    const val = e.target.value;
    setForm((prev) => ({ ...prev, [field]: val === '' ? undefined : isNaN(Number(val)) ? val : Number(val) }));
  };

  const handleVisibleSegmentsChange = (e: SelectChangeEvent<number[]>) => {
    const value = e.target.value;
    setForm((prev) => ({
      ...prev,
      visibleSegmentIds: typeof value === 'string' ? value.split(',').map(Number) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const payload: UserFormData = {
      ...form,
      title: form.title || undefined,
      segmentId: form.segmentId || undefined,
      departmentId: form.departmentId || undefined,
    };

    try {
      if (isEdit) {
        await updateUser(Number(id), payload);
      } else {
        await createUser(payload);
      }
      navigate('/settings/users');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
        <IconButton onClick={() => navigate('/settings/users')} aria-label="Back to users">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4">
          {isEdit ? 'Edit User' : 'New User'}
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ p: 3 }}>
        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            {/* Email */}
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Email"
                type="email"
                required
                fullWidth
                value={form.email}
                onChange={handleTextChange('email')}
              />
            </Grid>

            {/* Role */}
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth required>
                <InputLabel>Role</InputLabel>
                <Select value={form.role} label="Role" onChange={handleSelectChange('role')}>
                  {ROLES.map((r) => (
                    <MenuItem key={r} value={r}>{r}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* First Name */}
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="First Name"
                required
                fullWidth
                value={form.firstName}
                onChange={handleTextChange('firstName')}
              />
            </Grid>

            {/* Last Name */}
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Last Name"
                required
                fullWidth
                value={form.lastName}
                onChange={handleTextChange('lastName')}
              />
            </Grid>

            {/* Title */}
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Title"
                fullWidth
                value={form.title || ''}
                onChange={handleTextChange('title')}
              />
            </Grid>

            {/* Segment */}
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Segment</InputLabel>
                <Select
                  value={form.segmentId !== undefined ? String(form.segmentId) : ''}
                  label="Segment"
                  onChange={handleSelectChange('segmentId')}
                >
                  <MenuItem value="">None</MenuItem>
                  {segments.map((s) => (
                    <MenuItem key={s.id} value={String(s.id)}>{s.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Department */}
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Department</InputLabel>
                <Select
                  value={form.departmentId !== undefined ? String(form.departmentId) : ''}
                  label="Department"
                  onChange={handleSelectChange('departmentId')}
                >
                  <MenuItem value="">None</MenuItem>
                  {departments.map((d) => (
                    <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Active */}
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={form.isActive ?? true}
                    onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                  />
                }
                label="Active"
              />
            </Grid>

            {/* Visible Segments */}
            <Grid size={{ xs: 12 }}>
              <FormControl fullWidth>
                <InputLabel>Visible Segments</InputLabel>
                <Select
                  multiple
                  value={form.visibleSegmentIds || []}
                  onChange={handleVisibleSegmentsChange}
                  input={<OutlinedInput label="Visible Segments" />}
                  renderValue={(selected) =>
                    segments
                      .filter((s) => selected.includes(s.id))
                      .map((s) => s.name)
                      .join(', ')
                  }
                >
                  {segments.map((s) => (
                    <MenuItem key={s.id} value={s.id}>
                      <Checkbox checked={(form.visibleSegmentIds || []).includes(s.id)} />
                      <ListItemText primary={s.name} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                Determines which organizational segments this user can view data for
              </Typography>
            </Grid>
          </Grid>

          {/* Actions */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 4 }}>
            <Button variant="outlined" onClick={() => navigate('/settings/users')}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Update User' : 'Create User'}
            </Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}
