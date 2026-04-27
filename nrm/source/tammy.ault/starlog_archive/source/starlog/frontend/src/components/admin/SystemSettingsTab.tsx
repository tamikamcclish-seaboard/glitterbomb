import { useState, useEffect, useCallback } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import SaveIcon from '@mui/icons-material/Save';
import {
  useSystemSettings,
  useUpdateSystemSettings,
} from '../../api/hooks/useSettings';
import { useToast } from '../shared';
import type { SystemSettings } from '../../types';

// ── Validation ──

interface ValidationErrors {
  standardWorkWeekHours?: string;
  overThresholdHours?: string;
  dataRetentionMonths?: string;
}

function validate(form: SystemSettings): ValidationErrors {
  const errors: ValidationErrors = {};

  if (form.standardWorkWeekHours <= 0) {
    errors.standardWorkWeekHours = 'Must be a positive number';
  }

  if (form.overThresholdHours <= 0) {
    errors.overThresholdHours = 'Must be a positive number';
  } else if (form.overThresholdHours < form.standardWorkWeekHours) {
    errors.overThresholdHours =
      'Must be greater than or equal to standard work week hours';
  }

  if (form.dataRetentionMonths <= 0) {
    errors.dataRetentionMonths = 'Must be a positive number';
  }

  return errors;
}

// ── Component ──

export function SystemSettingsTab() {
  const { data, isLoading, error: loadError } = useSystemSettings();
  const { mutate, isLoading: isSaving } = useUpdateSystemSettings();
  const { showToast } = useToast();

  const [form, setForm] = useState<SystemSettings>({
    standardWorkWeekHours: 40,
    overThresholdHours: 45,
    dataRetentionMonths: 36,
  });
  const [errors, setErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    if (data) {
      setForm(data);
    }
  }, [data]);

  const handleChange = useCallback(
    (field: keyof SystemSettings, value: string) => {
      const numValue = Number(value);
      setForm((prev) => ({ ...prev, [field]: numValue }));
      // Clear field error on change
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    },
    [],
  );

  const handleSave = useCallback(async () => {
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});

    try {
      await mutate(form);
      showToast('System settings saved successfully', 'success');
    } catch {
      showToast('Failed to save system settings', 'error');
    }
  }, [form, mutate, showToast]);

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (loadError) {
    return <Alert severity="error">{loadError}</Alert>;
  }

  return (
    <Card variant="outlined" sx={{ maxWidth: 600 }}>
      <CardContent>
        <Typography variant="h6" sx={{ mb: 3 }}>
          System Configuration
        </Typography>

        {/* Standard Work Week Hours */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="body1" fontWeight={700} sx={{ mb: 0.5 }}>
            Standard Work Week Hours
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Standard hours for 100% utilization reporting
          </Typography>
          <TextField
            type="number"
            size="small"
            value={form.standardWorkWeekHours}
            onChange={(e) =>
              handleChange('standardWorkWeekHours', e.target.value)
            }
            error={!!errors.standardWorkWeekHours}
            helperText={errors.standardWorkWeekHours}
            inputProps={{ min: 1, step: 1 }}
            sx={{ width: 140 }}
          />
        </Box>

        {/* Over-Threshold Hours */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="body1" fontWeight={700} sx={{ mb: 0.5 }}>
            Overtime Warning Threshold
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Hours highlighted in red on dashboards and reports
          </Typography>
          <TextField
            type="number"
            size="small"
            value={form.overThresholdHours}
            onChange={(e) =>
              handleChange('overThresholdHours', e.target.value)
            }
            error={!!errors.overThresholdHours}
            helperText={errors.overThresholdHours}
            inputProps={{ min: 1, step: 1 }}
            sx={{ width: 140 }}
          />
        </Box>

        {/* Data Retention */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="body1" fontWeight={700} sx={{ mb: 0.5 }}>
            Data Retention Period (months)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Minimum retention required: 36 months (3 years)
          </Typography>
          <TextField
            type="number"
            size="small"
            value={form.dataRetentionMonths}
            onChange={(e) =>
              handleChange('dataRetentionMonths', e.target.value)
            }
            error={!!errors.dataRetentionMonths}
            helperText={errors.dataRetentionMonths}
            inputProps={{ min: 1, step: 1 }}
            sx={{ width: 140 }}
          />
        </Box>

        {/* Save */}
        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? 'Saving…' : 'Save Settings'}
        </Button>
      </CardContent>
    </Card>
  );
}
