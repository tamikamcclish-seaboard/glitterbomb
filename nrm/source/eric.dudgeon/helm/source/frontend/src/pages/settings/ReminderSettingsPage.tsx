import { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Switch, FormControlLabel, TextField,
  Button, Snackbar, Alert, Stack, Divider,
} from '@mui/material';
import { getReminderSettings, updateReminderSettings } from '../../api/settings';

interface ReminderForm {
  remindersEnabled: boolean;
  notifyOnNewApproval: boolean;
  overdueReminderEnabled: boolean;
  overdueDays: number;
  reminderFrequencyDays: number;
}

const DEFAULTS: ReminderForm = {
  remindersEnabled: false,
  notifyOnNewApproval: true,
  overdueReminderEnabled: true,
  overdueDays: 14,
  reminderFrequencyDays: 3,
};

export default function ReminderSettingsPage() {
  const [form, setForm] = useState<ReminderForm>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; severity: 'success' | 'error'; message: string }>({
    open: false, severity: 'success', message: '',
  });

  useEffect(() => { document.title = 'Reminder Settings — HELM'; }, []);

  useEffect(() => {
    getReminderSettings()
      .then((data) => {
        setForm({
          remindersEnabled: Boolean(data.remindersEnabled ?? DEFAULTS.remindersEnabled),
          notifyOnNewApproval: Boolean(data.notifyOnNewApproval ?? DEFAULTS.notifyOnNewApproval),
          overdueReminderEnabled: Boolean(data.overdueReminderEnabled ?? DEFAULTS.overdueReminderEnabled),
          overdueDays: Number(data.overdueDays ?? DEFAULTS.overdueDays),
          reminderFrequencyDays: Number(data.reminderFrequencyDays ?? DEFAULTS.reminderFrequencyDays),
        });
      })
      .catch(() => {
        setSnackbar({ open: true, severity: 'error', message: 'Failed to load reminder settings' });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateReminderSettings(form as unknown as Record<string, unknown>);
      setSnackbar({ open: true, severity: 'success', message: 'Reminder settings saved' });
    } catch {
      setSnackbar({ open: true, severity: 'error', message: 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  const update = <K extends keyof ReminderForm>(key: K, value: ReminderForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 3 }}>Reminder Settings</Typography>
        <Typography>Loading…</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 3 }}>
        Reminder Settings
      </Typography>

      <Paper sx={{ p: 3, maxWidth: 600 }}>
        <FormControlLabel
          control={
            <Switch
              checked={form.remindersEnabled}
              onChange={(_, checked) => update('remindersEnabled', checked)}
            />
          }
          label={<Typography variant="h6">Enable Email Reminders</Typography>}
        />

        <Divider sx={{ my: 2 }} />

        <Stack spacing={3} sx={{ pl: 2, opacity: form.remindersEnabled ? 1 : 0.5, pointerEvents: form.remindersEnabled ? 'auto' : 'none' }}>
          <FormControlLabel
            control={
              <Switch
                checked={form.notifyOnNewApproval}
                disabled={!form.remindersEnabled}
                onChange={(_, checked) => update('notifyOnNewApproval', checked)}
              />
            }
            label="Notify on New Approval Submission"
          />

          <Box>
            <FormControlLabel
              control={
                <Switch
                  checked={form.overdueReminderEnabled}
                  disabled={!form.remindersEnabled}
                  onChange={(_, checked) => update('overdueReminderEnabled', checked)}
                />
              }
              label="Enable Overdue Reminders"
            />

            <Stack
              direction="row"
              spacing={2}
              sx={{
                pl: 4, mt: 1,
                opacity: form.overdueReminderEnabled && form.remindersEnabled ? 1 : 0.5,
                pointerEvents: form.overdueReminderEnabled && form.remindersEnabled ? 'auto' : 'none',
              }}
            >
              <TextField
                label="Overdue After (days)"
                type="number"
                size="small"
                value={form.overdueDays}
                onChange={(e) => update('overdueDays', Math.max(1, parseInt(e.target.value, 10) || 1))}
                disabled={!form.remindersEnabled || !form.overdueReminderEnabled}
                slotProps={{ htmlInput: { min: 1 } }}
                sx={{ width: 180 }}
              />
              <TextField
                label="Reminder Frequency (days)"
                type="number"
                size="small"
                value={form.reminderFrequencyDays}
                onChange={(e) => update('reminderFrequencyDays', Math.max(1, parseInt(e.target.value, 10) || 1))}
                disabled={!form.remindersEnabled || !form.overdueReminderEnabled}
                slotProps={{ htmlInput: { min: 1 } }}
                sx={{ width: 180 }}
              />
            </Stack>
          </Box>
        </Stack>

        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end' }}>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save Settings'}
          </Button>
        </Box>
      </Paper>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          severity={snackbar.severity}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
