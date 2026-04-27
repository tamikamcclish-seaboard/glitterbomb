import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import SendRoundedIcon from '@mui/icons-material/SendRounded';

import type { ApplicationRecord, ExercisePlan } from '../types';
import ManifestCard from './ManifestCard';
import { formatBootOrder, sortServers } from '../hooks/useExercisePlan';
import { sendDrRequest } from '../utils/api';

function formatDateReadable(dateStr: string): string {
  if (!dateStr) return '(not set)';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function buildEmailContent(exercisePlan: ExercisePlan, selectedApplications: ApplicationRecord[]): { subject: string; body: string } {
  const subject = exercisePlan.name || 'DR Exercise Request';

  const lines: string[] = [
    'Hello,',
    '',
    `Please ensure the following servers are ready in DR by ${formatDateReadable(exercisePlan.readyByDate)}.`,
    '',
    `Exercise start: ${formatDateReadable(exercisePlan.startDate)}`,
    `Exercise end:   ${formatDateReadable(exercisePlan.endDate)}`,
    '',
    '── Server Manifest ──',
    '',
  ];

  for (const app of selectedApplications) {
    const selectedServerNames = exercisePlan.selectedServers[app.id] ?? [];
    const servers = app.servers
      .filter((s) => selectedServerNames.includes(s.serverName))
      .slice()
      .sort(sortServers);

    if (servers.length === 0) continue;

    const vpgOrder = formatBootOrder(app.vpgBootOrder);
    lines.push(`▸ ${app.name}  (VPG Boot Order: ${vpgOrder})`);
    for (const server of servers) {
      const bootOrder = formatBootOrder(server.serverBootOrder);
      const desc = server.description ? ` — ${server.description}` : '';
      const owner = server.owner ? ` (${server.owner})` : '';
      lines.push(`    [Boot: ${bootOrder}] ${server.serverName}${desc}${owner}`);
    }
    lines.push('');
  }

  lines.push('Thank you.');

  return { subject, body: lines.join('\n') };
}

interface ServerManifestProps {
  selectedApplications: ApplicationRecord[];
  exercisePlan: ExercisePlan;
}

export default function ServerManifest({ selectedApplications, exercisePlan }: ServerManifestProps) {
  const [sending, setSending] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; severity: 'success' | 'error'; message: string }>({
    open: false,
    severity: 'success',
    message: '',
  });

  const handleSend = async () => {
    const { subject, body } = buildEmailContent(exercisePlan, selectedApplications);
    setSending(true);
    try {
      await sendDrRequest('ned.bond@seaboardfoods.com', subject, body);
      setSnackbar({ open: true, severity: 'success', message: 'DR request email sent successfully.' });
    } catch (err: any) {
      setSnackbar({ open: true, severity: 'error', message: `Failed to send email: ${err.message}` });
    } finally {
      setSending(false);
    }
  };

  return (
    <Paper className="panel manifest-panel" elevation={0}>
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="h2">Selected server manifest</Typography>
            <Typography className="panel-intro">Review every server that needs to be available in DR for the selected application set.</Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={sending ? <CircularProgress size={18} color="inherit" /> : <SendRoundedIcon />}
            onClick={handleSend}
            disabled={selectedApplications.length === 0 || sending}
            sx={{ flexShrink: 0, mt: 0.5 }}
          >
            {sending ? 'Sending…' : 'Send DR Request'}
          </Button>
        </Box>
        {selectedApplications.length === 0 ? (
          <Alert severity="info">The manifest will populate after you select an application from the catalog.</Alert>
        ) : (
          <Box className="manifest-grid">
            {selectedApplications.map((application) => (
              <ManifestCard
                key={application.id}
                application={application}
                status={exercisePlan.applicationStatuses[application.id]}
                selectedServerNames={exercisePlan.selectedServers[application.id] ?? []}
              />
            ))}
          </Box>
        )}
      </Stack>
      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar((s) => ({ ...s, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Paper>
  );
}
