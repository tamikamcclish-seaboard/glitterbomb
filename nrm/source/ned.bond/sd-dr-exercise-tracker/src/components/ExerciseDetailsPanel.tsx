import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ADUser, ExercisePlan } from '../types';
import { searchUsers } from '../utils/api';

interface ExerciseDetailsPanelProps {
  exercisePlan: ExercisePlan;
  selectedApplicationCount: number;
  selectedServerCount: number;
  timelineMessage: string | null;
  onFieldChange: <T extends keyof ExercisePlan>(field: T, value: ExercisePlan[T]) => void;
}

function ExerciseDetailsPanel({
  exercisePlan,
  selectedApplicationCount,
  selectedServerCount,
  timelineMessage,
  onFieldChange,
}: ExerciseDetailsPanelProps) {
  const [adOptions, setAdOptions] = useState<ADUser[]>([]);
  const [adLoading, setAdLoading] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchOptions = useCallback((query: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length < 2) {
      setAdOptions([]);
      setAdLoading(false);
      return;
    }
    setAdLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const users = await searchUsers(query);
        setAdOptions(users);
      } catch {
        setAdOptions([]);
      } finally {
        setAdLoading(false);
      }
    }, 350);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  return (
    <Paper className="panel detail-panel" elevation={0}>
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="h2">Exercise details</Typography>
          <Typography className="panel-intro">Capture the DR window and who is coordinating the server availability request.</Typography>
        </Box>
        <Alert severity="info">
          All applications from the VPG layout are available. Applications with at least one SD-owned server are tagged with an <strong>SD</strong> badge.
        </Alert>
        <TextField
          label="Exercise name"
          placeholder="Quarterly SD DR Exercise"
          value={exercisePlan.name}
          onChange={(event) => onFieldChange('name', event.target.value)}
          fullWidth
        />
        <Autocomplete
          multiple
          freeSolo
          options={adOptions.map((u) => u.displayName)}
          value={exercisePlan.coordinator}
          inputValue={inputValue}
          onInputChange={(_event, newInputValue) => {
            setInputValue(newInputValue);
            fetchOptions(newInputValue);
          }}
          onChange={(_event, newValue) => {
            onFieldChange('coordinator', newValue as string[]);
          }}
          loading={adLoading}
          renderTags={(value, getTagProps) =>
            value.map((option, index) => {
              const { key, ...rest } = getTagProps({ index });
              return <Chip key={key} label={option} size="small" {...rest} />;
            })
          }
          renderInput={(params) => (
            <TextField
              {...params}
              label="Coordinators"
              placeholder={exercisePlan.coordinator.length === 0 ? 'Search Active Directory…' : ''}
              slotProps={{
                ...params.slotProps,
                input: {
                  ...params.slotProps.input,
                  endAdornment: (
                    <>
                      {adLoading ? <CircularProgress color="inherit" size={18} /> : null}
                      {params.slotProps.input.endAdornment}
                    </>
                  ),
                },
              }}
            />
          )}
          fullWidth
        />
        <Box className="date-grid">
          <TextField label="Ready in DR by" type="date" value={exercisePlan.readyByDate} onChange={(event) => onFieldChange('readyByDate', event.target.value)} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
          <TextField label="Exercise start" type="date" value={exercisePlan.startDate} onChange={(event) => onFieldChange('startDate', event.target.value)} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
          <TextField label="Exercise end" type="date" value={exercisePlan.endDate} onChange={(event) => onFieldChange('endDate', event.target.value)} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
        </Box>
        {timelineMessage ? <Alert severity="warning">{timelineMessage}</Alert> : null}
        <TextField label="Exercise notes" placeholder="Dependencies, call schedule, or DR environment assumptions" value={exercisePlan.notes} onChange={(event) => onFieldChange('notes', event.target.value)} multiline minRows={4} fullWidth />
        <Divider />
        <Box className="summary-band">
          <Box>
            <Typography className="summary-label">Coverage summary</Typography>
            <Typography className="summary-value">{selectedApplicationCount === 1 ? '1 application selected' : `${selectedApplicationCount} applications selected`}</Typography>
          </Box>
          <Box>
            <Typography className="summary-label">Server impact</Typography>
            <Typography className="summary-value">{selectedServerCount} servers</Typography>
          </Box>
        </Box>
      </Stack>
    </Paper>
  );
}

export default ExerciseDetailsPanel;
