import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import type { ApplicationRecord, ExercisePlan, ReadinessStatus } from '../types';
import { readinessOptions } from '../hooks/useExercisePlan';

interface ExerciseTrackerProps {
  selectedApplications: ApplicationRecord[];
  selectedOrderMap: Map<string, number>;
  exercisePlan: ExercisePlan;
  onStatusChange: (applicationId: string, status: ReadinessStatus) => void;
  onNotesChange: (applicationId: string, notes: string) => void;
}

export default function ExerciseTracker({
  selectedApplications,
  selectedOrderMap,
  exercisePlan,
  onStatusChange,
  onNotesChange,
}: ExerciseTrackerProps) {
  return (
    <Paper className="panel" elevation={0}>
      <Stack spacing={2}>
        <Box>
          <Typography variant="h2">Exercise tracker</Typography>
          <Typography className="panel-intro">Track readiness for each selected application and keep app-specific notes with the exercise.</Typography>
        </Box>
        {selectedApplications.length === 0 ? (
          <Alert severity="info">Select one or more applications to start the tracking grid.</Alert>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Application</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Servers</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Notes</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {selectedApplications.map((application) => (
                <TableRow key={application.id}>
                  <TableCell>{application.name}</TableCell>
                  <TableCell>{selectedOrderMap.get(application.id)}</TableCell>
                  <TableCell>{application.serverCount}</TableCell>
                  <TableCell>
                    <TextField
                      select
                      size="small"
                      value={exercisePlan.applicationStatuses[application.id] ?? 'Planned'}
                      onChange={(event) => onStatusChange(application.id, event.target.value as ReadinessStatus)}
                      sx={{ minWidth: 160 }}
                    >
                      {readinessOptions.map((option) => (
                        <MenuItem key={option} value={option}>
                          {option}
                        </MenuItem>
                      ))}
                    </TextField>
                  </TableCell>
                  <TableCell>
                    <TextField
                      placeholder="Owner follow-up or validation notes"
                      size="small"
                      value={exercisePlan.applicationNotes[application.id] ?? ''}
                      onChange={(event) => onNotesChange(application.id, event.target.value)}
                      fullWidth
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Stack>
    </Paper>
  );
}
