import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, TextField, Select, MenuItem, FormControl,
  InputLabel, FormControlLabel, Switch, Paper, Button, IconButton,
  Alert, CircularProgress, Divider,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import Grid from '@mui/material/Grid';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  getApprovalRoute, createApprovalRoute, updateApprovalRoute,
  type ApprovalRouteFormData, type ApprovalStep, type ApprovalThreshold,
} from '../../api/settings';
import { getSegments, type SegmentOption } from '../../api/investments';

interface StepRow {
  stepOrder: number;
  stepName: string;
  approvalMode: string;
  isRequired: boolean;
  approverDescription: string;
}

interface ThresholdRow {
  minAmount: string;
  maxAmount: string;
  requiredStep: string;
  description: string;
}

export default function ApprovalRouteFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = id !== undefined;

  useEffect(() => {
    document.title = isEdit ? 'Edit Approval Route — HELM' : 'New Approval Route — HELM';
  }, [isEdit]);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [segmentId, setSegmentId] = useState<string>('');
  const [isActive, setIsActive] = useState(true);
  const [changeTolerance, setChangeTolerance] = useState('');

  const [steps, setSteps] = useState<StepRow[]>([
    { stepOrder: 1, stepName: '', approvalMode: 'any', isRequired: true, approverDescription: '' },
  ]);
  const [thresholds, setThresholds] = useState<ThresholdRow[]>([]);

  const [segments, setSegments] = useState<SegmentOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSegments().then(setSegments).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    setLoading(true);
    getApprovalRoute(Number(id))
      .then((route) => {
        setName(route.name);
        setDescription(route.description ?? '');
        setSegmentId(route.segmentId != null ? String(route.segmentId) : '');
        setIsActive(route.isActive);
        setChangeTolerance(route.changeTolerance != null ? String(route.changeTolerance) : '');
        setSteps(
          route.steps
            .sort((a: ApprovalStep, b: ApprovalStep) => a.stepOrder - b.stepOrder)
            .map((s: ApprovalStep) => ({
              stepOrder: s.stepOrder,
              stepName: s.stepName,
              approvalMode: s.approvalMode ?? 'any',
              isRequired: s.isRequired,
              approverDescription: s.approverDescription ?? '',
            })),
        );
        setThresholds(
          route.thresholds.map((t: ApprovalThreshold) => ({
            minAmount: String(t.minAmount),
            maxAmount: t.maxAmount != null ? String(t.maxAmount) : '',
            requiredStep: String(t.requiredStep),
            description: t.description ?? '',
          })),
        );
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const addStep = () => {
    setSteps((prev) => [
      ...prev,
      { stepOrder: prev.length + 1, stepName: '', approvalMode: 'any', isRequired: true, approverDescription: '' },
    ]);
  };

  const removeStep = (idx: number) => {
    setSteps((prev) => prev.filter((_, i) => i !== idx).map((s, i) => ({ ...s, stepOrder: i + 1 })));
  };

  const updateStep = (idx: number, field: keyof StepRow, value: string | boolean) => {
    setSteps((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const addThreshold = () => {
    setThresholds((prev) => [...prev, { minAmount: '0', maxAmount: '', requiredStep: '1', description: '' }]);
  };

  const removeThreshold = (idx: number) => {
    setThresholds((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateThreshold = (idx: number, field: keyof ThresholdRow, value: string) => {
    setThresholds((prev) => prev.map((t, i) => (i === idx ? { ...t, [field]: value } : t)));
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    if (steps.some((s) => !s.stepName.trim())) {
      setError('All steps must have a name');
      return;
    }

    setSaving(true);
    setError(null);

    const data: ApprovalRouteFormData = {
      name: name.trim(),
      description: description.trim() || undefined,
      segmentId: segmentId ? Number(segmentId) : null,
      isActive,
      changeTolerance: changeTolerance ? Number(changeTolerance) : null,
      steps: steps.map((s) => ({
        stepOrder: s.stepOrder,
        stepName: s.stepName.trim(),
        approvalMode: s.approvalMode,
        isRequired: s.isRequired,
        approverDescription: s.approverDescription.trim() || null,
      })),
      thresholds: thresholds.length > 0
        ? thresholds.map((t) => ({
            minAmount: Number(t.minAmount),
            maxAmount: t.maxAmount ? Number(t.maxAmount) : null,
            requiredStep: Number(t.requiredStep),
            description: t.description.trim() || null,
          }))
        : undefined,
    };

    try {
      if (isEdit) {
        await updateApprovalRoute(Number(id), data);
      } else {
        await createApprovalRoute(data);
      }
      navigate('/settings/workflow');
    } catch (err: unknown) {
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
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 1 }}>
        <IconButton onClick={() => navigate('/settings/workflow')} aria-label="Back to workflows">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          {isEdit ? 'Edit Approval Route' : 'New Approval Route'}
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Route Details</Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Name"
              required
              fullWidth
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl fullWidth>
              <InputLabel>Segment</InputLabel>
              <Select
                value={segmentId}
                label="Segment"
                onChange={(e: SelectChangeEvent) => setSegmentId(e.target.value)}
              >
                <MenuItem value="">All Segments</MenuItem>
                {segments.map((s) => (
                  <MenuItem key={s.id} value={String(s.id)}>{s.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              label="Description"
              fullWidth
              multiline
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Change Tolerance %"
              type="number"
              fullWidth
              value={changeTolerance}
              onChange={(e) => setChangeTolerance(e.target.value)}
              slotProps={{ htmlInput: { min: 0, max: 100 } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControlLabel
              control={<Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />}
              label="Active"
              sx={{ mt: 1 }}
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Steps builder */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, flex: 1 }}>Approval Steps</Typography>
          <Button startIcon={<AddIcon />} onClick={addStep} size="small">Add Step</Button>
        </Box>
        {steps.map((step, idx) => (
          <Paper key={idx} variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Grid container spacing={2} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 1 }}>
                <Typography variant="subtitle2" color="text.secondary" sx={{ textAlign: 'center' }}>
                  #{step.stepOrder}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}>
                <TextField
                  label="Step Name"
                  required
                  fullWidth
                  size="small"
                  value={step.stepName}
                  onChange={(e) => updateStep(idx, 'stepName', e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 2 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Mode</InputLabel>
                  <Select
                    value={step.approvalMode}
                    label="Mode"
                    onChange={(e: SelectChangeEvent) => updateStep(idx, 'approvalMode', e.target.value)}
                  >
                    <MenuItem value="any">Any</MenuItem>
                    <MenuItem value="all">All</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}>
                <TextField
                  label="Approver Description"
                  fullWidth
                  size="small"
                  value={step.approverDescription}
                  onChange={(e) => updateStep(idx, 'approverDescription', e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 2 }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={step.isRequired}
                      onChange={(e) => updateStep(idx, 'isRequired', e.target.checked)}
                      size="small"
                    />
                  }
                  label="Required"
                />
              </Grid>
              <Grid size={{ xs: 1 }}>
                <IconButton
                  onClick={() => removeStep(idx)}
                  disabled={steps.length <= 1}
                  size="small"
                  color="error"
                  aria-label="Remove step"
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Grid>
            </Grid>
          </Paper>
        ))}
      </Paper>

      {/* Thresholds builder */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, flex: 1 }}>Thresholds</Typography>
          <Button startIcon={<AddIcon />} onClick={addThreshold} size="small">Add Threshold</Button>
        </Box>
        {thresholds.length === 0 && (
          <Typography color="text.secondary">No thresholds — all amounts will follow the same approval path.</Typography>
        )}
        {thresholds.map((t, idx) => (
          <Paper key={idx} variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Grid container spacing={2} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 12, sm: 3 }}>
                <TextField
                  label="Min Amount"
                  type="number"
                  fullWidth
                  size="small"
                  value={t.minAmount}
                  onChange={(e) => updateThreshold(idx, 'minAmount', e.target.value)}
                  slotProps={{ htmlInput: { min: 0 } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}>
                <TextField
                  label="Max Amount"
                  type="number"
                  fullWidth
                  size="small"
                  value={t.maxAmount}
                  onChange={(e) => updateThreshold(idx, 'maxAmount', e.target.value)}
                  placeholder="No limit"
                  slotProps={{ htmlInput: { min: 0 } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 2 }}>
                <TextField
                  label="Required Step"
                  type="number"
                  fullWidth
                  size="small"
                  value={t.requiredStep}
                  onChange={(e) => updateThreshold(idx, 'requiredStep', e.target.value)}
                  slotProps={{ htmlInput: { min: 1 } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}>
                <TextField
                  label="Description"
                  fullWidth
                  size="small"
                  value={t.description}
                  onChange={(e) => updateThreshold(idx, 'description', e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 1 }}>
                <IconButton onClick={() => removeThreshold(idx)} size="small" color="error" aria-label="Remove threshold">
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Grid>
            </Grid>
          </Paper>
        ))}
      </Paper>

      <Divider sx={{ mb: 3 }} />

      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button variant="contained" onClick={handleSubmit} disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Route'}
        </Button>
        <Button onClick={() => navigate('/settings/workflow')}>Cancel</Button>
      </Box>
    </Box>
  );
}
