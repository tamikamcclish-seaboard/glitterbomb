import React, { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import type { Invoice } from '../../types';
import styles from './SOWDrawer.module.css';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface InvoiceFormPayload extends Invoice {
  // Invoice already contains all necessary fields
}

interface FormValues {
  invoiceNumber: string;
  invoiceDate: string;
  invoicePeriod: string;
  amount: string;
  isFinal: boolean;
  status: Invoice['status'];
  notes: string;
}

interface FormErrors {
  invoiceNumber?: string;
  invoiceDate?: string;
  amount?: string;
}

export interface InvoiceFormProps {
  recordId: string;
  /** When provided, the form is in edit mode; null means add mode. */
  initial?: Invoice | null;
  /** True when invoicing is currently blocked (AR not approved). */
  blocked?: boolean;
  onSubmit: (invoice: Invoice) => void;
  onCancel: () => void;
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

const STATUS_OPTIONS: { value: Invoice['status']; label: string }[] = [
  { value: 'Received', label: 'Received' },
  { value: 'Under Review', label: 'Under Review' },
  { value: 'Hold', label: 'Hold' },
  { value: 'Approved for AP', label: 'Approved for AP' },
];

function buildInitialValues(initial: Invoice | null | undefined): FormValues {
  if (!initial) {
    return {
      invoiceNumber: '',
      invoiceDate: '',
      invoicePeriod: '',
      amount: '',
      isFinal: false,
      status: 'Received',
      notes: '',
    };
  }
  return {
    invoiceNumber: initial.invoiceNumber,
    invoiceDate: initial.invoiceDate,
    invoicePeriod: initial.invoicePeriod ?? '',
    amount: String(initial.amount),
    isFinal: initial.isFinal,
    status: initial.status,
    notes: initial.notes ?? '',
  };
}

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  if (!values.invoiceNumber.trim()) {
    errors.invoiceNumber = 'Invoice number is required.';
  }
function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  if (!values.invoiceNumber) {
    errors.invoiceNumber = 'Invoice number is required.';
  }
  if (!values.invoiceDate) {
    errors.invoiceDate = 'Invoice date is required.';
  }
  const parsed = parseFloat(values.amount);
  if (!values.amount || isNaN(parsed)) {
    errors.amount = 'Amount is required.';
  } else if (parsed <= 0) {
    errors.amount = 'Amount must be greater than zero.';
  }
  return errors;
}

// ─────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────

export function InvoiceForm({ recordId, initial, blocked, onSubmit, onCancel }: InvoiceFormProps) {
  const isEdit = Boolean(initial);
  const [values, setValues] = useState<FormValues>(() => buildInitialValues(initial));
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  // Re-initialise when switching between add / edit targets
  useEffect(() => {
    setValues(buildInitialValues(initial));
    setErrors({});
    setSubmitted(false);
  }, [initial, recordId]);

  const handleChange =
    (field: keyof FormValues) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = e.target.type === 'checkbox'
        ? (e.target as HTMLInputElement).checked
        : e.target.value;
      setValues((prev) => ({ ...prev, [field]: value }));
      if (submitted) {
        setErrors(validate({ ...values, [field]: value }));
      }
    };

  const handleFinalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((prev) => ({ ...prev, isFinal: e.target.checked }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const errs = validate(values);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSubmit({
      id: initial?.id || crypto.randomUUID(),
      invoiceNumber: values.invoiceNumber.trim(),
      invoiceDate: values.invoiceDate,
      invoicePeriod: values.invoicePeriod.trim() || undefined,
      amount: parseFloat(values.amount),
      isFinal: values.isFinal,
      status: values.status,
      notes: values.notes.trim() || undefined,
    });
  };

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      className={styles.invoiceForm}
      aria-label={isEdit ? 'Edit invoice' : 'Add invoice'}
    >
      <Typography variant="subtitle2" className={styles.formTitle}>
        {isEdit ? 'Edit Invoice' : 'New Invoice'}
      </Typography>

      {blocked && (
        <Alert severity="warning" className={styles.blockedAlert}>
          Invoicing is blocked — AR approval has not been received for this SOW.
        </Alert>
      )}

      {/* Row 1 — Invoice number + status */}
      <Box className={styles.formRow}>
        <TextField
          required
          size="small"
          label="Invoice Number"
          value={values.invoiceNumber}
          onChange={handleChange('invoiceNumber')}
          error={Boolean(errors.invoiceNumber)}
          helperText={errors.invoiceNumber}
          className={styles.formField}
          inputProps={{ 'aria-required': true }}
        />
        {isEdit && (
          <TextField
            select
            size="small"
            label="Status"
            value={values.status}
            onChange={handleChange('status')}
            className={styles.formFieldSm}
          >
            {STATUS_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Box>

      {/* Row 2 — Invoice date + period */}
      <Box className={styles.formRow}>
        <TextField
          required
          size="small"
          label="Invoice Date"
          type="date"
          value={values.invoiceDate}
          onChange={handleChange('invoiceDate')}
          error={Boolean(errors.invoiceDate)}
          helperText={errors.invoiceDate}
          InputLabelProps={{ shrink: true }}
          className={styles.formField}
          inputProps={{ 'aria-required': true }}
        />
        <TextField
          size="small"
          label="Invoice Period"
          placeholder="e.g. 2026-01"
          value={values.invoicePeriod}
          onChange={handleChange('invoicePeriod')}
          className={styles.formField}
        />
      </Box>

      {/* Row 3 — Amount */}
      <Box className={styles.formRow}>
        <TextField
          required
          size="small"
          label="Amount"
          type="number"
          value={values.amount}
          onChange={handleChange('amount')}
          error={Boolean(errors.amount)}
          helperText={errors.amount}
          InputProps={{
            startAdornment: <InputAdornment position="start">$</InputAdornment>,
            inputProps: { min: 0.01, step: '0.01', 'aria-required': true },
          }}
          className={styles.formField}
        />
      </Box>

      {/* Row 4 — Notes */}
      <TextField
        size="small"
        label="Notes"
        multiline
        rows={2}
        value={values.notes}
        onChange={handleChange('notes')}
        className={styles.formFieldFull}
        placeholder="Optional — describe what this invoice covers"
      />

      {/* Row 5 — Final invoice toggle */}
      <Box className={styles.finalRow}>
        <FormControlLabel
          control={
            <Checkbox
              checked={values.isFinal}
              onChange={handleFinalChange}
              color="primary"
              size="small"
            />
          }
          label={
            <span className={styles.finalLabel}>
              Mark as <strong>final invoice</strong> for this SOW
            </span>
          }
        />
        <FormHelperText className={styles.finalHint}>
          Signals that no further invoices will be submitted against this SOW.
        </FormHelperText>
      </Box>

      {/* Actions */}
      <Box className={styles.formActions}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<CancelOutlinedIcon />}
          onClick={onCancel}
          className={styles.btnSecondary}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          size="small"
          startIcon={<SaveOutlinedIcon />}
          className={styles.btnPrimary}
        >
          {isEdit ? 'Save Changes' : 'Add Invoice'}
        </Button>
      </Box>
    </Box>
  );
}
