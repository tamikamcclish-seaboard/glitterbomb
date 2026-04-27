import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, TextField, Select, MenuItem, FormControl, InputLabel,
  Paper, Button, Grid, Alert, InputAdornment, IconButton, Stack,
  CircularProgress,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import { getBudget, createBudget, updateBudget, type BudgetFormData } from '../../api/budgets';
import { getSegments, type SegmentOption } from '../../api/investments';

const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

const STATUS_OPTIONS = ['draft', 'active', 'closed'] as const;

interface LineItemRow {
  category: string;
  description: string;
  amount: number | '';
}

const emptyLineItem = (): LineItemRow => ({ category: '', description: '', amount: '' });

export default function BudgetFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  useEffect(() => {
    document.title = isEditMode ? 'Edit Budget — HELM' : 'New Budget — HELM';
  }, [isEditMode]);

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [segments, setSegments] = useState<SegmentOption[]>([]);

  // Form fields
  const [name, setName] = useState('');
  const [segmentId, setSegmentId] = useState<number | ''>('');
  const [fiscalYear, setFiscalYear] = useState(currentYear);
  const [totalAmount, setTotalAmount] = useState<number | ''>('');
  const [status, setStatus] = useState('draft');
  const [notes, setNotes] = useState('');
  const [lineItems, setLineItems] = useState<LineItemRow[]>([]);

  // Load segments
  useEffect(() => {
    getSegments()
      .then(setSegments)
      .catch(() => setError('Failed to load segments'));
  }, []);

  // Load existing budget for edit mode
  useEffect(() => {
    if (!isEditMode || !id) return;
    setLoading(true);
    getBudget(Number(id))
      .then((b) => {
        setName(b.name);
        setSegmentId(b.segment?.id ?? '');
        setFiscalYear(b.fiscalYear);
        setTotalAmount(b.totalAmount);
        setStatus(b.status);
        setNotes(b.notes ?? '');
        setLineItems(
          (b.lineItems ?? []).map((li: { category: string; description: string | null; amount: number }) => ({
            category: li.category,
            description: li.description ?? '',
            amount: li.amount,
          }))
        );
      })
      .catch(() => setError('Failed to load budget'))
      .finally(() => setLoading(false));
  }, [isEditMode, id]);

  const lineItemsTotal = lineItems.reduce((sum, li) => sum + (typeof li.amount === 'number' ? li.amount : 0), 0);

  const handleAddLineItem = () => setLineItems(prev => [...prev, emptyLineItem()]);

  const handleRemoveLineItem = (index: number) =>
    setLineItems(prev => prev.filter((_, i) => i !== index));

  const handleLineItemChange = (index: number, field: keyof LineItemRow, value: string | number) => {
    setLineItems(prev => prev.map((li, i) => i === index ? { ...li, [field]: value } : li));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !segmentId || !totalAmount) return;

    setSaving(true);
    setError(null);

    const payload: BudgetFormData = {
      name: name.trim(),
      segmentId: segmentId as number,
      fiscalYear,
      totalAmount: totalAmount as number,
      notes: notes.trim() || undefined,
      lineItems: lineItems
        .filter(li => li.category.trim() && li.amount)
        .map(li => ({
          category: li.category.trim(),
          description: li.description.trim() || undefined,
          amount: Number(li.amount),
        })),
    };

    try {
      let result;
      if (isEditMode && id) {
        result = await updateBudget(Number(id), { ...payload, status } as Partial<BudgetFormData> & { status?: string });
      } else {
        result = await createBudget(payload);
      }
      navigate(`/budgets/${result.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save budget');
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
        {isEditMode ? 'Edit Budget' : 'New Budget'}
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <form onSubmit={handleSubmit}>
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Budget Details</Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Name"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth required>
                <InputLabel>Segment</InputLabel>
                <Select
                  value={segmentId}
                  label="Segment"
                  onChange={(e: SelectChangeEvent<number | ''>) => setSegmentId(e.target.value as number)}
                >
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
                  onChange={(e: SelectChangeEvent<number>) => setFiscalYear(Number(e.target.value))}
                >
                  {yearOptions.map(y => (
                    <MenuItem key={y} value={y}>{y}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Total Amount"
                type="number"
                value={totalAmount}
                onChange={e => setTotalAmount(e.target.value ? Number(e.target.value) : '')}
                required
                fullWidth
                slotProps={{
                  input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
                }}
              />
            </Grid>
            {isEditMode && (
              <Grid size={{ xs: 12, sm: 4 }}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={status}
                    label="Status"
                    onChange={(e: SelectChangeEvent) => setStatus(e.target.value)}
                  >
                    {STATUS_OPTIONS.map(s => (
                      <MenuItem key={s} value={s}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}
            <Grid size={{ xs: 12 }}>
              <TextField
                label="Notes"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                multiline
                minRows={3}
                fullWidth
              />
            </Grid>
          </Grid>
        </Paper>

        {/* Line Items */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">Line Items</Typography>
            <Button startIcon={<AddIcon />} onClick={handleAddLineItem} size="small">
              Add Line Item
            </Button>
          </Box>

          {lineItems.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
              No line items yet. Click "Add Line Item" to begin.
            </Typography>
          ) : (
            <Stack spacing={2}>
              {lineItems.map((li, idx) => (
                <Grid container spacing={1.5} key={idx} sx={{ alignItems: 'center' }}>
                  <Grid size={{ xs: 12, sm: 3.5 }}>
                    <TextField
                      label="Category"
                      value={li.category}
                      onChange={e => handleLineItemChange(idx, 'category', e.target.value)}
                      fullWidth
                      size="small"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4.5 }}>
                    <TextField
                      label="Description"
                      value={li.description}
                      onChange={e => handleLineItemChange(idx, 'description', e.target.value)}
                      fullWidth
                      size="small"
                    />
                  </Grid>
                  <Grid size={{ xs: 10, sm: 3 }}>
                    <TextField
                      label="Amount"
                      type="number"
                      value={li.amount}
                      onChange={e => handleLineItemChange(idx, 'amount', e.target.value ? Number(e.target.value) : '')}
                      fullWidth
                      size="small"
                      slotProps={{
                        input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
                      }}
                    />
                  </Grid>
                  <Grid size={{ xs: 2, sm: 1 }}>
                    <IconButton onClick={() => handleRemoveLineItem(idx)} size="small" color="error" aria-label="Remove line item">
                      <CloseIcon />
                    </IconButton>
                  </Grid>
                </Grid>
              ))}

              <Box sx={{ textAlign: 'right', pt: 1, borderTop: 1, borderColor: 'divider' }}>
                <Typography variant="body2" color="text.secondary">
                  Line Items Total:{' '}
                  <Typography component="span" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>
                    ${lineItemsTotal.toLocaleString('en-US', { minimumFractionDigits: 0 })}
                  </Typography>
                </Typography>
              </Box>
            </Stack>
          )}
        </Paper>

        {/* Actions */}
        <Stack direction="row" spacing={2} sx={{ justifyContent: 'flex-end' }}>
          <Button variant="outlined" onClick={() => navigate(isEditMode ? `/budgets/${id}` : '/budgets')}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving…' : isEditMode ? 'Update Budget' : 'Create Budget'}
          </Button>
        </Stack>
      </form>
    </Box>
  );
}
