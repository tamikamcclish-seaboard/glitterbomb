import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, TextField, Select, MenuItem, FormControl, InputLabel,
  Paper, Button, Grid, Alert, Switch, FormControlLabel, InputAdornment,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  CircularProgress,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import {
  getForecast,
  createForecast,
  updateForecast,
  updateForecastEntries,
  type ForecastFormData,
  type ForecastEntryUpdate,
} from '../../api/forecasts';
import { getSegments, type SegmentOption } from '../../api/investments';

const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const LOCK_OPTIONS = Array.from({ length: 13 }, (_, i) => i); // 0-12

interface EntryRow {
  month: number;
  forecast: number | '';
  actual: number | '';
  notes: string;
}

const emptyEntries = (): EntryRow[] =>
  Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    forecast: '',
    actual: '',
    notes: '',
  }));

export default function ForecastFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  useEffect(() => {
    document.title = isEditMode ? 'Edit Forecast — HELM' : 'New Forecast — HELM';
  }, [isEditMode]);

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [segments, setSegments] = useState<SegmentOption[]>([]);

  // Form fields
  const [name, setName] = useState('');
  const [segmentId, setSegmentId] = useState<number | ''>('');
  const [fiscalYear, setFiscalYear] = useState(currentYear);
  const [version, setVersion] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [lockedThroughMonth, setLockedThroughMonth] = useState(0);
  const [entries, setEntries] = useState<EntryRow[]>(emptyEntries());

  // Load segments
  useEffect(() => {
    getSegments()
      .then(setSegments)
      .catch(() => setError('Failed to load segments'));
  }, []);

  // Load existing forecast for edit mode
  useEffect(() => {
    if (!isEditMode || !id) return;
    setLoading(true);
    getForecast(Number(id))
      .then((f) => {
        setName(f.name);
        setSegmentId(f.segmentId);
        setFiscalYear(f.fiscalYear);
        setVersion(f.version);
        setIsActive(f.isActive);
        setLockedThroughMonth(f.lockedThroughMonth);
        // Populate entries grid from existing entries
        const grid = emptyEntries();
        for (const entry of f.entries) {
          if (entry.month >= 1 && entry.month <= 12) {
            const row = grid[entry.month - 1];
            row.forecast = (typeof row.forecast === 'number' ? row.forecast : 0) + (entry.forecastAmount ?? 0);
            row.actual = (typeof row.actual === 'number' ? row.actual : 0) + (entry.actualAmount ?? 0);
            row.notes = entry.notes ?? row.notes;
          }
        }
        setEntries(grid);
      })
      .catch(() => setError('Failed to load forecast'))
      .finally(() => setLoading(false));
  }, [isEditMode, id]);

  const handleSegmentChange = (e: SelectChangeEvent<number | ''>) => {
    setSegmentId(e.target.value as number);
  };

  const handleEntryChange = (month: number, field: 'forecast' | 'actual' | 'notes', value: string) => {
    setEntries(prev => prev.map(e => {
      if (e.month !== month) return e;
      if (field === 'notes') return { ...e, notes: value };
      return { ...e, [field]: value === '' ? '' : Number(value) };
    }));
  };

  const forecastTotal = entries.reduce((s, e) => s + (typeof e.forecast === 'number' ? e.forecast : 0), 0);
  const actualTotal = entries.reduce((s, e) => s + (typeof e.actual === 'number' ? e.actual : 0), 0);

  const handleSubmit = async () => {
    if (!name.trim()) { setError('Name is required'); return; }
    if (!segmentId) { setError('Segment is required'); return; }
    if (!fiscalYear) { setError('Fiscal Year is required'); return; }

    setSaving(true);
    setError(null);
    try {
      const formData: ForecastFormData = {
        name: name.trim(),
        segmentId: segmentId as number,
        fiscalYear,
      };

      const hasEntries = entries.some(e =>
        (typeof e.forecast === 'number' && e.forecast !== 0) ||
        (typeof e.actual === 'number' && e.actual !== 0) ||
        e.notes.trim()
      );

      if (isEditMode && id) {
        await updateForecast(Number(id), {
          ...formData,
        });
        // Also update entries
        if (hasEntries) {
          const entryData: ForecastEntryUpdate[] = entries
            .filter(e =>
              (typeof e.forecast === 'number' && e.forecast !== 0) ||
              (typeof e.actual === 'number' && e.actual !== 0) ||
              e.notes.trim()
            )
            .map(e => ({
              month: e.month,
              year: fiscalYear,
              forecastAmount: typeof e.forecast === 'number' ? e.forecast : 0,
              actualAmount: typeof e.actual === 'number' ? e.actual : 0,
              notes: e.notes.trim() || undefined,
            }));
          await updateForecastEntries(Number(id), entryData);
        }
        navigate(`/forecasts/${id}`);
      } else {
        // Create: include entries in the create call
        if (hasEntries) {
          formData.entries = entries
            .filter(e =>
              (typeof e.forecast === 'number' && e.forecast !== 0) ||
              (typeof e.actual === 'number' && e.actual !== 0) ||
              e.notes.trim()
            )
            .map(e => ({
              month: e.month,
              year: fiscalYear,
              forecastAmount: typeof e.forecast === 'number' ? e.forecast : 0,
              actualAmount: typeof e.actual === 'number' ? e.actual : 0,
              notes: e.notes.trim() || undefined,
            }));
        }
        const created = await createForecast(formData);
        navigate(`/forecasts/${created.id}`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save forecast');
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
      <Typography variant="h4" sx={{ mb: 3 }}>
        {isEditMode ? 'Edit Forecast' : 'New Forecast'}
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              fullWidth
              required
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl fullWidth required>
              <InputLabel>Segment</InputLabel>
              <Select value={segmentId} label="Segment" onChange={handleSegmentChange}>
                {segments.map(s => (
                  <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl fullWidth required>
              <InputLabel>Fiscal Year</InputLabel>
              <Select
                value={fiscalYear}
                label="Fiscal Year"
                onChange={(e) => setFiscalYear(Number(e.target.value))}
              >
                {yearOptions.map(y => (
                  <MenuItem key={y} value={y}>{y}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          {isEditMode && (
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Version"
                type="number"
                value={version}
                onChange={(e) => setVersion(Number(e.target.value) || 1)}
                fullWidth
                slotProps={{ htmlInput: { min: 1 } }}
              />
            </Grid>
          )}
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl fullWidth>
              <InputLabel>Lock Through Month</InputLabel>
              <Select
                value={lockedThroughMonth}
                label="Lock Through Month"
                onChange={(e) => setLockedThroughMonth(Number(e.target.value))}
              >
                {LOCK_OPTIONS.map(m => (
                  <MenuItem key={m} value={m}>
                    {m === 0 ? 'None' : MONTH_NAMES[m - 1]}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControlLabel
              control={<Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />}
              label="Active"
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Monthly Entry Grid */}
      <Paper sx={{ mb: 3 }}>
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6">Monthly Entries</Typography>
        </Box>
        <TableContainer>
          <Table size="small" aria-label="Monthly forecast entries">
            <TableHead>
              <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
                <TableCell>Month</TableCell>
                <TableCell align="right">Forecast ($)</TableCell>
                <TableCell align="right">Actual ($)</TableCell>
                <TableCell>Notes</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.month}>
                  <TableCell sx={{ fontWeight: 500 }}>{MONTH_NAMES[entry.month - 1]}</TableCell>
                  <TableCell align="right">
                    <TextField
                      type="number"
                      size="small"
                      value={entry.forecast}
                      onChange={(e) => handleEntryChange(entry.month, 'forecast', e.target.value)}
                      sx={{ width: 140 }}
                      slotProps={{
                        input: {
                          startAdornment: <InputAdornment position="start">$</InputAdornment>,
                          sx: { textAlign: 'right' },
                        },
                      }}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <TextField
                      type="number"
                      size="small"
                      value={entry.actual}
                      onChange={(e) => handleEntryChange(entry.month, 'actual', e.target.value)}
                      sx={{ width: 140 }}
                      slotProps={{
                        input: {
                          startAdornment: <InputAdornment position="start">$</InputAdornment>,
                          sx: { textAlign: 'right' },
                        },
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      value={entry.notes}
                      onChange={(e) => handleEntryChange(entry.month, 'notes', e.target.value)}
                      sx={{ width: 200 }}
                      placeholder="Optional"
                    />
                  </TableCell>
                </TableRow>
              ))}
              {/* Totals */}
              <TableRow sx={{ '& td': { fontWeight: 700, borderTop: 2, borderColor: 'divider' } }}>
                <TableCell>Total</TableCell>
                <TableCell align="right">
                  ${forecastTotal.toLocaleString('en-US', { minimumFractionDigits: 0 })}
                </TableCell>
                <TableCell align="right">
                  ${actualTotal.toLocaleString('en-US', { minimumFractionDigits: 0 })}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Submit */}
      <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
        <Button onClick={() => navigate(isEditMode && id ? `/forecasts/${id}` : '/forecasts')}>
          Cancel
        </Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving}>
          {saving ? 'Saving…' : isEditMode ? 'Update Forecast' : 'Create Forecast'}
        </Button>
      </Box>
    </Box>
  );
}
