import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormControlLabel,
  Switch,
  Paper,
  Button,
  Grid,
  Alert,
  InputAdornment,
  Chip,
  CircularProgress,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import {
  getInvestment,
  createInvestment,
  updateInvestment,
  getSegments,
  getDepartments,
} from '../../api/investments';
import type {
  InvestmentFormData,
  InvestmentDetail,
  SegmentOption,
  DepartmentOption,
} from '../../api/investments';
import { calculateRoi } from '../../utils/roiCalculator';
import type { RoiResults } from '../../utils/roiCalculator';
import { getInvestmentCustomFields, saveInvestmentCustomFields, getActiveCustomFieldSections } from '../../api/customFields';
import type { CustomFieldSectionWithValues } from '../../api/customFields';

const CATEGORIES = [
  'COMPLIANCE',
  'EQUITY_CONTRIBUTION',
  'EXPANSION',
  'IT',
  'PROFIT_IMPROVEMENT',
  'REPLACEMENT',
  'UNBUDGETED_IDEA',
] as const;

const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;

function formatCategoryLabel(cat: string): string {
  return cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}

export default function InvestmentFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  useEffect(() => {
    document.title = isEditMode ? 'Edit Investment — HELM' : 'New Investment — HELM';
  }, [isEditMode]);

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existing, setExisting] = useState<InvestmentDetail | null>(null);

  const [segments, setSegments] = useState<SegmentOption[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [segmentId, setSegmentId] = useState<number | ''>('');
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [category, setCategory] = useState('');
  const [requestedAmount, setRequestedAmount] = useState<number | ''>('');
  const [fiscalYear, setFiscalYear] = useState(new Date().getFullYear());
  const [priority, setPriority] = useState('medium');
  const [budgetedAmount, setBudgetedAmount] = useState<number | ''>('');
  const [requestedStartDate, setRequestedStartDate] = useState('');
  const [requestedEndDate, setRequestedEndDate] = useState('');
  const [plannedDurationMonths, setPlannedDurationMonths] = useState<number | ''>('');
  const [vendor, setVendor] = useState('');

  // Seaboard Review
  const [departmentalReview, setDepartmentalReview] = useState('');

  // Custom Fields
  const [customSections, setCustomSections] = useState<CustomFieldSectionWithValues[]>([]);
  const [customValues, setCustomValues] = useState<Record<number, string>>({});
  const [corporateReview, setCorporateReview] = useState('');
  const [dailysDepartment, setDailysDepartment] = useState('');
  const [tccbDepartment, setTccbDepartment] = useState('');
  const [foodsEnergyLocation, setFoodsEnergyLocation] = useState('');

  // ROI fields (auto-calc or manual)
  const [autoCalc, setAutoCalc] = useState(true);
  const [annualCashFlow, setAnnualCashFlow] = useState<number | ''>('');
  const [discountRatePct, setDiscountRatePct] = useState<number | ''>('');
  const [estimatedRoi, setEstimatedRoi] = useState<number | ''>('');
  const [npv, setNpv] = useState<number | ''>('');
  const [irr, setIrr] = useState<number | ''>('');
  const [paybackPeriodMonths, setPaybackPeriodMonths] = useState<number | ''>('');

  // Load segments, departments
  useEffect(() => {
    Promise.all([getSegments(), getDepartments()])
      .then(([segs, depts]) => {
        setSegments(segs);
        setDepartments(depts);
      })
      .catch(() => setError('Failed to load form options'));

    // Load custom field sections for create mode
    if (!isEditMode) {
      getActiveCustomFieldSections()
        .then((res) => setCustomSections(res.sections))
        .catch(() => {});
    }
  }, [isEditMode]);

  // Load existing investment for edit mode
  useEffect(() => {
    if (!isEditMode || !id) return;
    setLoading(true);
    getInvestment(Number(id))
      .then((inv) => {
        if (inv.status !== 'UNSUBMITTED' && inv.status !== 'REMANDED') {
          setError(`Cannot edit investment with status "${inv.status}". Only UNSUBMITTED or REMANDED investments can be edited.`);
          setLoading(false);
          return;
        }
        setExisting(inv);
        setTitle(inv.title);
        setDescription(inv.description ?? '');
        setSegmentId(inv.segment?.id ?? '');
        setDepartmentId(inv.department?.id ?? '');
        setCategory(inv.category);
        setRequestedAmount(inv.requestedAmount);
        setFiscalYear(inv.fiscalYear);
        setPriority(inv.priority);
        setBudgetedAmount(inv.budgetedAmount ?? '');
        setRequestedStartDate(inv.requestedStartDate ?? '');
        setRequestedEndDate(inv.requestedEndDate ?? '');
        setPlannedDurationMonths(inv.plannedDurationMonths ?? '');
        setVendor(inv.vendor ?? '');
        setDepartmentalReview(inv.departmentalReview ?? '');
        setCorporateReview(inv.corporateReview ?? '');
        setDailysDepartment(inv.dailysDepartment ?? '');
        setTccbDepartment(inv.tccbDepartment ?? '');
        setFoodsEnergyLocation(inv.foodsEnergyLocation ?? '');
        // Load custom fields for edit mode
        getInvestmentCustomFields(Number(id))
          .then((res) => {
            setCustomSections(res.sections);
            const vals: Record<number, string> = {};
            for (const section of res.sections) {
              for (const field of section.fields) {
                if (field.value != null) vals[field.id] = field.value;
              }
            }
            setCustomValues(vals);
          })
          .catch(() => {});
        setEstimatedRoi(inv.estimatedRoi ?? '');
        setNpv(inv.npv ?? '');
        setIrr(inv.irr ?? '');
        setPaybackPeriodMonths(inv.paybackPeriodMonths ?? '');
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load investment');
        setLoading(false);
      });
  }, [isEditMode, id]);

  // Auto-set discount rate from selected segment
  useEffect(() => {
    if (segmentId === '') return;
    const seg = segments.find((s) => s.id === segmentId);
    if (seg?.discountRate != null) {
      setDiscountRatePct(seg.discountRate * 100);
    }
  }, [segmentId, segments]);

  // Auto-calculate ROI
  const roiResults: RoiResults | null = useMemo(() => {
    if (!autoCalc) return null;
    const amt = typeof requestedAmount === 'number' ? requestedAmount : 0;
    const cf = typeof annualCashFlow === 'number' ? annualCashFlow : 0;
    const dur = typeof plannedDurationMonths === 'number' ? plannedDurationMonths : 0;
    const dr = typeof discountRatePct === 'number' ? discountRatePct / 100 : 0.1;
    if (amt <= 0 || cf === 0) return null;
    return calculateRoi({
      investmentAmount: amt,
      annualCashFlow: cf,
      durationMonths: dur || 120,
      discountRate: dr,
    });
  }, [autoCalc, requestedAmount, annualCashFlow, plannedDurationMonths, discountRatePct]);

  // Sync auto-calc results to form fields
  useEffect(() => {
    if (!autoCalc || !roiResults) return;
    setNpv(roiResults.npv);
    setEstimatedRoi(roiResults.roi);
    setIrr(roiResults.irr ?? '');
    setPaybackPeriodMonths(roiResults.paybackMonths ?? '');
  }, [autoCalc, roiResults]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!title.trim() || segmentId === '' || !category || requestedAmount === '') {
        setError('Please fill in all required fields.');
        return;
      }

      setSaving(true);
      setError(null);

      const formData: InvestmentFormData = {
        title: title.trim(),
        description: description.trim() || undefined,
        segmentId: segmentId as number,
        departmentId: departmentId !== '' ? (departmentId as number) : undefined,
        category,
        requestedAmount: requestedAmount as number,
        fiscalYear,
        priority,
        budgetedAmount: budgetedAmount !== '' ? (budgetedAmount as number) : undefined,
        estimatedRoi: estimatedRoi !== '' ? (estimatedRoi as number) : undefined,
        npv: npv !== '' ? (npv as number) : undefined,
        irr: irr !== '' ? (irr as number) : undefined,
        paybackPeriodMonths: paybackPeriodMonths !== '' ? (paybackPeriodMonths as number) : undefined,
        requestedStartDate: requestedStartDate || undefined,
        requestedEndDate: requestedEndDate || undefined,
        plannedDurationMonths: plannedDurationMonths !== '' ? (plannedDurationMonths as number) : undefined,
        vendor: vendor.trim() || undefined,
        departmentalReview: departmentalReview.trim() || undefined,
        corporateReview: corporateReview.trim() || undefined,
        dailysDepartment: dailysDepartment.trim() || undefined,
        tccbDepartment: tccbDepartment.trim() || undefined,
        foodsEnergyLocation: foodsEnergyLocation.trim() || undefined,
      };

      try {
        let result: InvestmentDetail;
        if (isEditMode && id) {
          result = await updateInvestment(Number(id), formData);
        } else {
          result = await createInvestment(formData);
        }
        // Save custom field values
        const cfEntries = Object.entries(customValues)
          .map(([fieldId, value]) => ({ fieldId: Number(fieldId), value: value || null }));
        if (cfEntries.length > 0) {
          await saveInvestmentCustomFields(result.id, cfEntries);
        }
        navigate(`/investments/${result.id}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save investment');
        setSaving(false);
      }
    },
    [
      title, description, segmentId, departmentId, category, requestedAmount,
      fiscalYear, priority, budgetedAmount, estimatedRoi, npv, irr,
      paybackPeriodMonths, requestedStartDate, requestedEndDate,
      plannedDurationMonths, vendor, departmentalReview, corporateReview,
      dailysDepartment, tccbDepartment, foodsEnergyLocation, customValues,
      isEditMode, id, navigate,
    ],
  );

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error && isEditMode && !existing) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
        <Button sx={{ mt: 2 }} onClick={() => navigate('/investments')}>Back to Investments</Button>
      </Box>
    );
  }

  const npvColor = roiResults ? (roiResults.npv > 0 ? 'success' : 'error') : 'default';
  const roiColor = roiResults ? (roiResults.roi > 0 ? 'success' : 'error') : 'default';
  const irrDisplay = roiResults?.irr != null ? `${(roiResults.irr * 100).toFixed(1)}%` : '—';

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        {isEditMode ? 'Edit Investment' : 'New Investment'}
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          {/* Main Form */}
          <Grid size={{ xs: 12, md: 8 }}>
            {/* Basic Info */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom>Basic Information</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    label="Title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    fullWidth
                    required
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    label="Description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    fullWidth
                    multiline
                    rows={3}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth required>
                    <InputLabel>Organization / Segment</InputLabel>
                    <Select
                      value={segmentId}
                      label="Organization / Segment"
                      onChange={(e: SelectChangeEvent<number | ''>) => setSegmentId(e.target.value as number)}
                    >
                      {segments.map((s) => (
                        <MenuItem key={s.id} value={s.id}>{s.name} ({s.code})</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Department</InputLabel>
                    <Select
                      value={departmentId}
                      label="Department"
                      onChange={(e: SelectChangeEvent<number | ''>) => setDepartmentId(e.target.value as number)}
                    >
                      <MenuItem value="">None</MenuItem>
                      {departments.map((d) => (
                        <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth required>
                    <InputLabel>Category</InputLabel>
                    <Select
                      value={category}
                      label="Category"
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {CATEGORIES.map((c) => (
                        <MenuItem key={c} value={c}>{formatCategoryLabel(c)}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Priority</InputLabel>
                    <Select
                      value={priority}
                      label="Priority"
                      onChange={(e) => setPriority(e.target.value)}
                    >
                      {PRIORITIES.map((p) => (
                        <MenuItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Investment Amount"
                    type="number"
                    value={requestedAmount}
                    onChange={(e) => setRequestedAmount(e.target.value ? Number(e.target.value) : '')}
                    fullWidth
                    required
                    slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Fiscal Year"
                    type="number"
                    value={fiscalYear}
                    onChange={(e) => setFiscalYear(Number(e.target.value))}
                    fullWidth
                    required
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Budgeted Amount"
                    type="number"
                    value={budgetedAmount}
                    onChange={(e) => setBudgetedAmount(e.target.value ? Number(e.target.value) : '')}
                    fullWidth
                    slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Vendor"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    fullWidth
                  />
                </Grid>
              </Grid>
            </Paper>

            {/* Financial Analysis */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Financial Analysis</Typography>
                <FormControlLabel
                  control={<Switch checked={autoCalc} onChange={(e) => setAutoCalc(e.target.checked)} />}
                  label="Auto-Calculate ROI"
                />
              </Box>

              {autoCalc && (
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      label="Annual Cash Flow"
                      type="number"
                      value={annualCashFlow}
                      onChange={(e) => setAnnualCashFlow(e.target.value ? Number(e.target.value) : '')}
                      fullWidth
                      slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                      helperText="Expected annual return"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      label="Duration"
                      type="number"
                      value={plannedDurationMonths}
                      onChange={(e) => setPlannedDurationMonths(e.target.value ? Number(e.target.value) : '')}
                      fullWidth
                      slotProps={{ input: { endAdornment: <InputAdornment position="end">months</InputAdornment> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      label="Discount Rate"
                      type="number"
                      value={discountRatePct}
                      onChange={(e) => setDiscountRatePct(e.target.value ? Number(e.target.value) : '')}
                      fullWidth
                      slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
                      helperText="Auto-set from organization"
                    />
                  </Grid>
                </Grid>
              )}

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    label="NPV"
                    type="number"
                    value={npv}
                    onChange={(e) => setNpv(e.target.value ? Number(e.target.value) : '')}
                    fullWidth
                    disabled={autoCalc}
                    slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    label="IRR"
                    type="number"
                    value={irr}
                    onChange={(e) => setIrr(e.target.value ? Number(e.target.value) : '')}
                    fullWidth
                    disabled={autoCalc}
                    slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    label="Estimated ROI"
                    type="number"
                    value={estimatedRoi}
                    onChange={(e) => setEstimatedRoi(e.target.value ? Number(e.target.value) : '')}
                    fullWidth
                    disabled={autoCalc}
                    slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    label="Payback Period"
                    type="number"
                    value={paybackPeriodMonths}
                    onChange={(e) => setPaybackPeriodMonths(e.target.value ? Number(e.target.value) : '')}
                    fullWidth
                    disabled={autoCalc}
                    slotProps={{ input: { endAdornment: <InputAdornment position="end">mo</InputAdornment> } }}
                  />
                </Grid>
              </Grid>
            </Paper>

            {/* Timeline */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom>Timeline</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Requested Start Date"
                    type="date"
                    value={requestedStartDate}
                    onChange={(e) => setRequestedStartDate(e.target.value)}
                    fullWidth
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Requested End Date"
                    type="date"
                    value={requestedEndDate}
                    onChange={(e) => setRequestedEndDate(e.target.value)}
                    fullWidth
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                {!autoCalc && (
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Planned Duration"
                      type="number"
                      value={plannedDurationMonths}
                      onChange={(e) => setPlannedDurationMonths(e.target.value ? Number(e.target.value) : '')}
                      fullWidth
                      slotProps={{ input: { endAdornment: <InputAdornment position="end">months</InputAdornment> } }}
                    />
                  </Grid>
                )}
              </Grid>
            </Paper>

            {/* Seaboard Review */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom>Seaboard Review</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Departmental Review"
                    value={departmentalReview}
                    onChange={(e) => setDepartmentalReview(e.target.value)}
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Corporate Review"
                    value={corporateReview}
                    onChange={(e) => setCorporateReview(e.target.value)}
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    label="Daily's Department"
                    value={dailysDepartment}
                    onChange={(e) => setDailysDepartment(e.target.value)}
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    label="TCCB Department"
                    value={tccbDepartment}
                    onChange={(e) => setTccbDepartment(e.target.value)}
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    label="Foods Energy Location"
                    value={foodsEnergyLocation}
                    onChange={(e) => setFoodsEnergyLocation(e.target.value)}
                    fullWidth
                  />
                </Grid>
              </Grid>
            </Paper>

            {/* Custom Fields */}
            {customSections.map((section) => (
              <Paper key={section.id} sx={{ p: 3, mb: 3 }}>
                <Typography variant="h6" gutterBottom>{section.name}</Typography>
                <Grid container spacing={2}>
                  {section.fields.map((field) => (
                    <Grid key={field.id} size={{ xs: 12, sm: field.fieldType === 'textarea' ? 12 : 6 }}>
                      <TextField
                        label={field.fieldName}
                        required={field.isRequired}
                        helperText={field.description || undefined}
                        value={customValues[field.id] ?? ''}
                        onChange={(e) => setCustomValues((prev) => ({ ...prev, [field.id]: e.target.value }))}
                        fullWidth
                        {...(field.fieldType === 'textarea' && { multiline: true, rows: 3 })}
                        {...(field.fieldType === 'number' && { type: 'number' })}
                        {...(field.fieldType === 'currency' && {
                          type: 'number',
                          slotProps: { input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } },
                        })}
                        {...(field.fieldType === 'date' && {
                          type: 'date',
                          slotProps: { inputLabel: { shrink: true } },
                        })}
                      />
                    </Grid>
                  ))}
                </Grid>
              </Paper>
            ))}

            {/* Actions */}
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={saving}
              >
                {saving ? 'Saving…' : isEditMode ? 'Update Investment' : 'Create Investment'}
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate(isEditMode ? `/investments/${id}` : '/investments')}
              >
                Cancel
              </Button>
            </Box>
          </Grid>

          {/* ROI Summary Sidebar */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Paper sx={{ p: 3, position: 'sticky', top: 80 }}>
              <Typography variant="h6" gutterBottom>ROI Summary</Typography>

              {roiResults ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Net Present Value</Typography>
                    <Typography variant="h5">
                      <Chip
                        label={formatCurrency(roiResults.npv)}
                        color={npvColor as 'success' | 'error' | 'default'}
                        size="medium"
                      />
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Internal Rate of Return</Typography>
                    <Typography variant="h5">{irrDisplay}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Return on Investment</Typography>
                    <Typography variant="h5">
                      <Chip
                        label={`${roiResults.roi}%`}
                        color={roiColor as 'success' | 'error' | 'default'}
                        size="medium"
                      />
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Payback Period</Typography>
                    <Typography variant="h5">
                      {roiResults.paybackMonths != null ? `${roiResults.paybackMonths} months` : '—'}
                    </Typography>
                  </Box>
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {autoCalc
                    ? 'Enter investment amount and annual cash flow to see ROI calculations.'
                    : 'Auto-calculate is off. Enter ROI values manually.'}
                </Typography>
              )}

              {!autoCalc && (npv !== '' || estimatedRoi !== '') && (
                <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {npv !== '' && (
                    <Box>
                      <Typography variant="body2" color="text.secondary">NPV</Typography>
                      <Typography variant="h6">{formatCurrency(npv as number)}</Typography>
                    </Box>
                  )}
                  {estimatedRoi !== '' && (
                    <Box>
                      <Typography variant="body2" color="text.secondary">ROI</Typography>
                      <Typography variant="h6">{estimatedRoi}%</Typography>
                    </Box>
                  )}
                </Box>
              )}
            </Paper>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
}
