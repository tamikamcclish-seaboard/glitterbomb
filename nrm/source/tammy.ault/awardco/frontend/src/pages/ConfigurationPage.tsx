import { useEffect, useState } from 'react';
import {
  Typography, Box, Tabs, Tab, Alert, CircularProgress, Snackbar,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  Switch, TextField, Button, Card, CardContent, Grid, Chip
} from '@mui/material';
import StatusChip from '../components/shared/StatusChip';
import { configApi } from '../api/configApi';
import type { RecognitionRule, SystemSetting, IntegrationStatus, IntegrationSystemStatus } from '../types/models';

export default function ConfigurationPage() {
  const [tab, setTab] = useState(0);
  const [rules, setRules] = useState<RecognitionRule[]>([]);
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [integration, setIntegration] = useState<IntegrationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [snackMsg, setSnackMsg] = useState('');

  useEffect(() => {
    Promise.all([configApi.getRules(), configApi.getSettings(), configApi.integrationStatus()])
      .then(([r, s, i]) => { setRules(r.data); setSettings(s.data); setIntegration(i.data); })
      .catch(() => setError('Failed to load configuration'))
      .finally(() => setLoading(false));
  }, []);

  const handleToggleRule = async (rule: RecognitionRule) => {
    try {
      await configApi.updateRule(rule.eventType, { ...rule, isEnabled: !rule.isEnabled });
      setRules(prev => prev.map(r => r.id === rule.id ? { ...r, isEnabled: !r.isEnabled } : r));
      setSnackMsg(`Rule ${!rule.isEnabled ? 'enabled' : 'disabled'}`);
    } catch { setSnackMsg('Failed to update rule'); }
  };

  const handleSaveSetting = async (setting: SystemSetting) => {
    try {
      await configApi.updateSettings([{ key: setting.key, value: setting.value }]);
      setSnackMsg('Setting saved');
    } catch { setSnackMsg('Failed to save setting'); }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <Box>
      <Typography variant="h1" gutterBottom>Configuration</Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Recognition Rules" />
        <Tab label="System Settings" />
        <Tab label="Integrations" />
      </Tabs>

      {tab === 0 && (
        <Paper>
          <TableContainer>
            <Table size="small">
              <TableHead><TableRow>
                <TableCell>Event Type</TableCell><TableCell>Email Subject</TableCell>
                <TableCell>Manager Notify (days)</TableCell><TableCell>Enabled</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {rules.map(rule => (
                  <TableRow key={rule.id}>
                    <TableCell><Chip label={rule.eventType} size="small" /></TableCell>
                    <TableCell>{rule.emailTemplateSubject}</TableCell>
                    <TableCell>{rule.managerNotifyDaysBefore}</TableCell>
                    <TableCell><Switch checked={rule.isEnabled} onChange={() => handleToggleRule(rule)} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {tab === 1 && (
        <Grid container spacing={2}>
          {settings.map(setting => (
            <Grid size={{ xs: 12, sm: 6 }} key={setting.key}>
              <Card>
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>{setting.key}</Typography>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <TextField size="small" fullWidth value={setting.value} onChange={e => setSettings(prev => prev.map(s => s.key === setting.key ? { ...s, value: e.target.value } : s))} />
                    <Button variant="outlined" size="small" onClick={() => handleSaveSetting(setting)}>Save</Button>
                  </Box>
                  {setting.description && <Typography variant="caption" color="text.secondary">{setting.description}</Typography>}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {tab === 2 && integration && (
        <Grid container spacing={2}>
          {(Object.entries(integration) as [string, IntegrationSystemStatus][]).map(([key, val]) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={key}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{key.replace(/([A-Z])/g, ' $1').trim()}</Typography>
                    <StatusChip status={val.status} />
                  </Box>
                  <Typography variant="body2" color="text.secondary">Last run: {val.lastRunTime ? new Date(val.lastRunTime).toLocaleString() : 'Never'}</Typography>
                  {val.lastError && <Alert severity="warning" sx={{ mt: 1 }}>{val.lastError}</Alert>}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Snackbar open={!!snackMsg} autoHideDuration={4000} onClose={() => setSnackMsg('')} message={snackMsg} />
    </Box>
  );
}
