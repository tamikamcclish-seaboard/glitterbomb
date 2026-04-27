import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import SaveIcon from '@mui/icons-material/Save';
import PreviewIcon from '@mui/icons-material/Preview';
import {
  useEmailSettings,
  useUpdateEmailSettings,
} from '../../api/hooks/useSettings';
import { useToast } from '../shared';
import type { EmailSettings } from '../../types';

// ── Constants ──

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

const TIME_OPTIONS = [
  '8:00 AM CST',
  '9:00 AM CST',
  '10:00 AM CST',
  '11:00 AM CST',
  '12:00 PM CST',
  '1:00 PM CST',
  '2:00 PM CST',
  '3:00 PM CST',
  '4:00 PM CST',
  '5:00 PM CST',
] as const;

const TEMPLATE_VARIABLES =
  '{ResourceName}, {WeekLabel}, {DateRange}, {SubmitLink}';

// ── Component ──

export function EmailSettingsTab() {
  const navigate = useNavigate();
  const { data, isLoading, error: loadError } = useEmailSettings();
  const { mutate, isLoading: isSaving } = useUpdateEmailSettings();
  const { showToast } = useToast();

  const [form, setForm] = useState<EmailSettings>({
    reminderEnabled: true,
    reminderSchedule: '0 0 18 * * 1',
    reminderDayOfWeek: 'Monday',
    reminderTime: '12:00 PM CST',
    resourceEmailTemplate:
      'Hi {ResourceName},\n\nTime sheet overdue. Please complete any un-submitted time-sheets for previous week by End-of-Day.',
    managerEmailTemplate:
      'Hi {ResourceName},\n\nThe following direct reports have not submitted time for {WeekLabel} ({DateRange}).\n\nPlease follow up with your team.',
  });

  useEffect(() => {
    if (data) {
      setForm(data);
    }
  }, [data]);

  const handleChange = useCallback(
    (field: keyof EmailSettings, value: string | boolean) => {
      setForm((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  const handleSave = useCallback(async () => {
    try {
      await mutate(form);
      showToast('Email settings saved successfully', 'success');
    } catch {
      showToast('Failed to save email settings', 'error');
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
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
        gap: 3,
      }}
    >
      {/* Left card — Configuration */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Reminder Email Configuration
          </Typography>

          {/* Enable / Disable toggle */}
          <Box sx={{ mb: 3 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={form.reminderEnabled}
                  onChange={(e) =>
                    handleChange('reminderEnabled', e.target.checked)
                  }
                />
              }
              label={
                <Box>
                  <Typography variant="body1" fontWeight={700}>
                    Enable Reminders
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Send Monday noon reminders for missing submissions
                  </Typography>
                </Box>
              }
              sx={{ alignItems: 'flex-start', ml: 0 }}
            />
          </Box>

          {/* Schedule */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="body1" fontWeight={700} sx={{ mb: 0.5 }}>
              Schedule
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Day of week and time
            </Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel id="day-label">Day</InputLabel>
                <Select
                  labelId="day-label"
                  label="Day"
                  value={form.reminderDayOfWeek}
                  onChange={(e) =>
                    handleChange('reminderDayOfWeek', e.target.value)
                  }
                >
                  {DAYS_OF_WEEK.map((day) => (
                    <MenuItem key={day} value={day}>
                      {day}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel id="time-label">Time</InputLabel>
                <Select
                  labelId="time-label"
                  label="Time"
                  value={form.reminderTime}
                  onChange={(e) =>
                    handleChange('reminderTime', e.target.value)
                  }
                >
                  {TIME_OPTIONS.map((time) => (
                    <MenuItem key={time} value={time}>
                      {time}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Box>

          {/* Schedule display (CRON) */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="text.secondary">
              CRON:{' '}
              <Typography component="code" variant="body2">
                {form.reminderSchedule}
              </Typography>
            </Typography>
          </Box>

          {/* Preview button */}
          <Button
            variant="outlined"
            startIcon={<PreviewIcon />}
            onClick={() => navigate('/admin/email-preview')}
          >
            Preview Email
          </Button>
        </CardContent>
      </Card>

      {/* Right card — Templates */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Email Templates
          </Typography>

          {/* Resource template */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="body1" fontWeight={700} sx={{ mb: 0.5 }}>
              Resource Email Template
            </Typography>
            <TextField
              multiline
              minRows={5}
              maxRows={10}
              fullWidth
              value={form.resourceEmailTemplate}
              onChange={(e) =>
                handleChange('resourceEmailTemplate', e.target.value)
              }
              placeholder="Template body sent to resources..."
            />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
              Variables: {TEMPLATE_VARIABLES}
            </Typography>
          </Box>

          {/* Manager template */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="body1" fontWeight={700} sx={{ mb: 0.5 }}>
              Manager Email Template
            </Typography>
            <TextField
              multiline
              minRows={5}
              maxRows={10}
              fullWidth
              value={form.managerEmailTemplate}
              onChange={(e) =>
                handleChange('managerEmailTemplate', e.target.value)
              }
              placeholder="Template body sent to managers..."
            />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
              Variables: {TEMPLATE_VARIABLES}
            </Typography>
          </Box>

          {/* Save button */}
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? 'Saving…' : 'Save Email Settings'}
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}
