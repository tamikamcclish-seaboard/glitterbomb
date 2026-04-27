import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Typography, Button, TextField, Select, MenuItem, FormControl,
  InputLabel, Paper, Stack, Checkbox, FormControlLabel, Switch, IconButton,
  List, ListItem, ListItemText, ListItemIcon, Chip, Alert, Skeleton,
} from '@mui/material';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import {
  getReport, getReportColumns, createReport, updateReport,
  type ReportColumn,
} from '../../api/reports';

const STATUSES = [
  'unsubmitted', 'pending', 'approved', 'denied', 'remanded', 'closed', 'invalidated',
];
const CATEGORIES = [
  'compliance', 'equity_contribution', 'expansion', 'it',
  'profit_improvement', 'replacement', 'unbudgeted_idea',
];

const formatLabel = (val: string) =>
  val.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

export default function ReportBuilderPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;

  useEffect(() => {
    document.title = isEdit ? 'Edit Report — HELM' : 'New Report — HELM';
  }, [isEdit]);

  const [availableColumns, setAvailableColumns] = useState<ReportColumn[]>([]);
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterFiscalYear, setFilterFiscalYear] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [isShared, setIsShared] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchColumns = useCallback(async () => {
    try {
      const cols = await getReportColumns();
      setAvailableColumns(cols);
    } catch (err) {
      console.error('Failed to fetch columns:', err);
    }
  }, []);

  const fetchReport = useCallback(async () => {
    if (!id) return;
    try {
      const report = await getReport(Number(id));
      setName(report.name);
      setDescription(report.description || '');
      setIsShared(report.isShared);
      setSortBy(report.sortBy || '');
      setSortDir((report.sortDir as 'asc' | 'desc') || 'asc');

      const cols: string[] = JSON.parse(report.columnsJson || '[]');
      setSelectedColumns(cols);

      const filters = JSON.parse(report.filtersJson || '{}');
      setFilterStatus(filters.status || '');
      setFilterCategory(filters.category || '');
      setFilterFiscalYear(filters.fiscalYear ? String(filters.fiscalYear) : '');
    } catch (err) {
      console.error('Failed to fetch report:', err);
      setError('Failed to load report');
    }
  }, [id]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchColumns();
      if (isEdit) await fetchReport();
      setLoading(false);
    };
    init();
  }, [fetchColumns, fetchReport, isEdit]);

  const toggleColumn = (key: string) => {
    setSelectedColumns(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const moveColumn = (index: number, direction: 'up' | 'down') => {
    const newCols = [...selectedColumns];
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= newCols.length) return;
    [newCols[index], newCols[target]] = [newCols[target], newCols[index]];
    setSelectedColumns(newCols);
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Report name is required');
      return;
    }
    if (selectedColumns.length === 0) {
      setError('Select at least one column');
      return;
    }

    setSaving(true);
    setError('');

    const filters: Record<string, unknown> = {};
    if (filterStatus) filters.status = filterStatus;
    if (filterCategory) filters.category = filterCategory;
    if (filterFiscalYear) filters.fiscalYear = Number(filterFiscalYear);

    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      columns: selectedColumns,
      filters,
      sortBy: sortBy || undefined,
      sortDir,
      isShared,
    };

    try {
      let saved;
      if (isEdit) {
        saved = await updateReport(Number(id), payload);
      } else {
        saved = await createReport(payload);
      }
      navigate(`/reports/${saved.id}/run`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save report');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Skeleton variant="text" width={200} height={40} />
        <Skeleton variant="rounded" height={400} sx={{ mt: 2 }} />
      </Box>
    );
  }

  const selectedColumnObjects = selectedColumns
    .map(key => availableColumns.find(c => c.key === key))
    .filter(Boolean) as ReportColumn[];

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto' }}>
      <Stack direction="row" spacing={1} sx={{ mb: 3, alignItems: 'center' }}>
        <IconButton onClick={() => navigate('/reports')} aria-label="Back to reports">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          {isEdit ? 'Edit Report' : 'New Report'}
        </Typography>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Stack spacing={3}>
        {/* Name & Description */}
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Details</Typography>
          <Stack spacing={2}>
            <TextField
              label="Report Name"
              required
              fullWidth
              value={name}
              onChange={e => setName(e.target.value)}
            />
            <TextField
              label="Description"
              fullWidth
              multiline
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </Stack>
        </Paper>

        {/* Column Picker */}
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">Columns</Typography>
            <Chip label={`${selectedColumns.length} selected`} size="small" color="primary" />
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            {/* Available columns */}
            <Box>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                Available Columns
              </Typography>
              <Paper variant="outlined" sx={{ maxHeight: 300, overflow: 'auto' }}>
                <List dense>
                  {availableColumns.map(col => (
                    <ListItem key={col.key} disablePadding sx={{ px: 1 }}>
                      <FormControlLabel
                        control={
                          <Checkbox
                            size="small"
                            checked={selectedColumns.includes(col.key)}
                            onChange={() => toggleColumn(col.key)}
                          />
                        }
                        label={
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                            <span>{col.label}</span>
                            <Chip label={col.type} size="small" variant="outlined" sx={{ fontSize: '0.65rem', height: 18 }} />
                          </Stack>
                        }
                        sx={{ width: '100%', m: 0, py: 0.25 }}
                      />
                    </ListItem>
                  ))}
                </List>
              </Paper>
            </Box>

            {/* Selected columns with reorder */}
            <Box>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                Selected Order
              </Typography>
              <Paper variant="outlined" sx={{ maxHeight: 300, overflow: 'auto' }}>
                {selectedColumnObjects.length === 0 ? (
                  <Typography color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
                    No columns selected
                  </Typography>
                ) : (
                  <List dense>
                    {selectedColumnObjects.map((col, idx) => (
                      <ListItem
                        key={col.key}
                        secondaryAction={
                          <Stack direction="row" spacing={0}>
                            <IconButton
                              size="small"
                              disabled={idx === 0}
                              onClick={() => moveColumn(idx, 'up')}
                              aria-label={`Move ${col.label} up`}
                            >
                              <ArrowUpwardIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              disabled={idx === selectedColumnObjects.length - 1}
                              onClick={() => moveColumn(idx, 'down')}
                              aria-label={`Move ${col.label} down`}
                            >
                              <ArrowDownwardIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                        }
                      >
                        <ListItemIcon sx={{ minWidth: 28 }}>
                          <Typography variant="caption" color="text.secondary">{idx + 1}</Typography>
                        </ListItemIcon>
                        <ListItemText primary={col.label} />
                      </ListItem>
                    ))}
                  </List>
                )}
              </Paper>
            </Box>
          </Box>
        </Paper>

        {/* Filters */}
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Filters</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={filterStatus}
                label="Status"
                onChange={e => setFilterStatus(e.target.value)}
              >
                <MenuItem value="">Any</MenuItem>
                {STATUSES.map(s => (
                  <MenuItem key={s} value={s}>{formatLabel(s)}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>Category</InputLabel>
              <Select
                value={filterCategory}
                label="Category"
                onChange={e => setFilterCategory(e.target.value)}
              >
                <MenuItem value="">Any</MenuItem>
                {CATEGORIES.map(c => (
                  <MenuItem key={c} value={c}>{formatLabel(c)}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Fiscal Year"
              type="number"
              size="small"
              fullWidth
              value={filterFiscalYear}
              onChange={e => setFilterFiscalYear(e.target.value)}
            />
          </Box>
        </Paper>

        {/* Sort */}
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Sorting</Typography>
          <Stack direction="row" spacing={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Sort By</InputLabel>
              <Select
                value={sortBy}
                label="Sort By"
                onChange={e => setSortBy(e.target.value)}
              >
                <MenuItem value="">Default</MenuItem>
                {selectedColumnObjects.map(col => (
                  <MenuItem key={col.key} value={col.key}>{col.label}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth size="small">
              <InputLabel>Direction</InputLabel>
              <Select
                value={sortDir}
                label="Direction"
                onChange={e => setSortDir(e.target.value as 'asc' | 'desc')}
              >
                <MenuItem value="asc">Ascending</MenuItem>
                <MenuItem value="desc">Descending</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </Paper>

        {/* Sharing */}
        <Paper variant="outlined" sx={{ p: 3 }}>
          <FormControlLabel
            control={<Switch checked={isShared} onChange={e => setIsShared(e.target.checked)} />}
            label="Share with team"
          />
        </Paper>

        {/* Actions */}
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
          <Button variant="outlined" onClick={() => navigate('/reports')}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Update Report' : 'Create & Run'}
          </Button>
        </Box>
      </Stack>
    </Box>
  );
}
