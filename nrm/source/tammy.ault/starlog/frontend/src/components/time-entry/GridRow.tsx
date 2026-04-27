import { useCallback, useMemo, useState } from 'react';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Autocomplete from '@mui/material/Autocomplete';
import Typography from '@mui/material/Typography';
import DeleteIcon from '@mui/icons-material/Delete';
import type { TimeEntryLine, Project, TaskItem, TaskCategory } from '../../types';

type DayKey = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';

const DAYS: DayKey[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
const DAY_FULL_LABELS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const NON_PROJECT_CATEGORIES: TaskCategory[] = [
  'PTO',
  'INC',
  'SR',
  'ME',
  'AuditSOX',
  'TrainingConference',
  'AIAutomation',
  'BusinessVerticalResearch',
  'Other',
];

const CATEGORY_DISPLAY: Record<string, string> = {
  PTO: 'PTO (EMPL)',
  INC: 'INC',
  SR: 'SR',
  ME: 'ME',
  AuditSOX: 'Audit/SOX',
  TrainingConference: 'Training/Conference',
  AIAutomation: 'AI/Automation',
  BusinessVerticalResearch: 'Business Vertical Research',
  Other: 'Other',
  Project: 'Project',
};

interface TaskOption {
  id: number;
  label: string;
  group: string;
  projectId: number | null;
  category: TaskCategory;
}

interface GridRowProps {
  line: TimeEntryLine;
  index: number;
  onLineChange: (index: number, updated: TimeEntryLine) => void;
  onRemove: (index: number) => void;
  onAllocatedHoursChange: (projectId: number, allocatedHours: number | null) => void;
  readOnly: boolean;
  projects: Project[];
  tasks: TaskItem[];
}

function clampHours(value: string): number {
  const num = parseFloat(value);
  if (isNaN(num)) return 0;
  return Math.min(24, Math.max(0, Math.round(num * 100) / 100));
}

export function GridRow({
  line,
  index,
  onLineChange,
  onRemove,
  onAllocatedHoursChange,
  readOnly,
  projects,
  tasks,
}: GridRowProps) {
  const taskOptions = useMemo<TaskOption[]>(() => {
    const options: TaskOption[] = [];

    // Project tasks
    const projectTasks = tasks.filter((t) => t.category === 'Project' && t.isActive);
    for (const task of projectTasks) {
      const project = projects.find((p) => p.id === task.projectId);
      options.push({
        id: task.id,
        label: project ? `${project.name} — ${task.name}` : task.name,
        group: 'Project Tasks',
        projectId: task.projectId,
        category: 'Project',
      });
    }

    // Non-project tasks
    const nonProjectTasks = tasks.filter(
      (t) => NON_PROJECT_CATEGORIES.includes(t.category) && t.isActive,
    );
    for (const task of nonProjectTasks) {
      options.push({
        id: task.id,
        label: `${CATEGORY_DISPLAY[task.category] || task.category} — ${task.name}`,
        group: 'Non-Project Tasks',
        projectId: null,
        category: task.category,
      });
    }

    return options;
  }, [tasks, projects]);

  const selectedTask = useMemo(
    () => taskOptions.find((opt) => opt.id === line.taskItemId) ?? null,
    [taskOptions, line.taskItemId],
  );

  const taskLabel = selectedTask?.label ?? `row ${index + 1}`;
  const rowTotal = DAYS.reduce((sum, day) => sum + (line[day] || 0), 0);

  const rowProject = useMemo(
    () => (selectedTask?.projectId ? projects.find((p) => p.id === selectedTask.projectId) ?? null : null),
    [selectedTask, projects],
  );

  const [localAllocated, setLocalAllocated] = useState<string>('');
  const [allocatedFocused, setAllocatedFocused] = useState(false);

  const displayAllocated = allocatedFocused ? localAllocated : (rowProject?.allocatedHours?.toString() ?? '');
  const remaining = rowProject?.remainingHours;

  const handleAllocatedFocus = useCallback(() => {
    setLocalAllocated(rowProject?.allocatedHours?.toString() ?? '');
    setAllocatedFocused(true);
  }, [rowProject]);

  const handleAllocatedBlur = useCallback(() => {
    setAllocatedFocused(false);
    if (!rowProject) return;
    const raw = localAllocated.trim();
    const newVal = raw === '' ? null : parseFloat(raw);
    if (newVal !== null && isNaN(newVal)) return;
    if (newVal !== (rowProject.allocatedHours ?? null)) {
      onAllocatedHoursChange(rowProject.id, newVal);
    }
  }, [localAllocated, rowProject, onAllocatedHoursChange]);

  const handleAllocatedInput = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setLocalAllocated(event.target.value);
    },
    [],
  );

  const handleTaskChange = useCallback(
    (_event: React.SyntheticEvent, value: TaskOption | null) => {
      onLineChange(index, {
        ...line,
        taskItemId: value?.id ?? 0,
      });
    },
    [index, line, onLineChange],
  );

  const handleHourChange = useCallback(
    (day: DayKey) => (event: React.ChangeEvent<HTMLInputElement>) => {
      const clamped = clampHours(event.target.value);
      onLineChange(index, { ...line, [day]: clamped });
    },
    [index, line, onLineChange],
  );

  const handleHourKeyDown = useCallback(
    (dayIndex: number) => (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        // Move focus to next row's same day cell
        const nextInput = document.querySelector<HTMLInputElement>(
          `[data-row="${index + 1}"][data-day="${dayIndex}"] input`,
        );
        nextInput?.focus();
        event.preventDefault();
      }
    },
    [index],
  );

  const handleNotesChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onLineChange(index, { ...line, notes: event.target.value || null });
    },
    [index, line, onLineChange],
  );

  const handleRemove = useCallback(() => {
    onRemove(index);
  }, [index, onRemove]);

  return (
    <TableRow hover>
      {/* Task selector */}
      <TableCell sx={{ minWidth: 280, position: 'sticky', left: 0, backgroundColor: 'background.paper', zIndex: 1 }}>
        <Autocomplete<TaskOption>
          value={selectedTask}
          onChange={handleTaskChange}
          options={taskOptions}
          groupBy={(option) => option.group}
          getOptionLabel={(option) => option.label}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          disabled={readOnly}
          size="small"
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder="Select task..."
              variant="outlined"
              size="small"
              aria-label={`Task for row ${index + 1}`}
            />
          )}
          sx={{ minWidth: 260 }}
        />
      </TableCell>

      {/* Project display */}
      <TableCell sx={{ minWidth: 120 }}>
        <Typography variant="body2" color="text.secondary" noWrap>
          {selectedTask
            ? selectedTask.category === 'Project'
              ? projects.find((p) => p.id === selectedTask.projectId)?.name ?? '—'
              : CATEGORY_DISPLAY[selectedTask.category] || selectedTask.category
            : '—'}
        </Typography>
      </TableCell>

      {/* Day hour cells */}
      {DAYS.map((day, dayIndex) => (
        <TableCell
          key={day}
          align="center"
          data-row={index}
          data-day={dayIndex}
          sx={{ minWidth: 72, px: 0.5 }}
        >
          {readOnly ? (
            <Typography variant="body2" align="center">
              {(line[day] || 0).toFixed(2)}
            </Typography>
          ) : (
            <TextField
              type="number"
              value={line[day] || ''}
              onChange={handleHourChange(day)}
              onKeyDown={handleHourKeyDown(dayIndex)}
              inputProps={{
                min: 0,
                max: 24,
                step: 0.25,
                'aria-label': `${DAY_FULL_LABELS[dayIndex]} hours for ${taskLabel}`,
                style: { textAlign: 'center', padding: '6px 4px' },
              }}
              size="small"
              variant="outlined"
              sx={{ width: 72 }}
            />
          )}
        </TableCell>
      ))}

      {/* Row total */}
      <TableCell align="center" sx={{ fontWeight: 600 }}>
        <Typography
          variant="body2"
          fontWeight={600}
          color={rowTotal >= 45 ? 'error.main' : 'text.primary'}
        >
          {rowTotal.toFixed(2)}
        </Typography>
      </TableCell>

      {/* Allocated hours */}
      <TableCell align="center" sx={{ minWidth: 90 }}>
        {rowProject ? (
          readOnly ? (
            <Typography variant="body2" align="center">
              {rowProject.allocatedHours?.toFixed(2) ?? '—'}
            </Typography>
          ) : (
            <TextField
              type="number"
              value={displayAllocated}
              onChange={handleAllocatedInput}
              onFocus={handleAllocatedFocus}
              onBlur={handleAllocatedBlur}
              inputProps={{
                min: 0,
                step: 0.25,
                'aria-label': `Allocated hours for ${rowProject.name}`,
                style: { textAlign: 'center', padding: '6px 4px' },
              }}
              size="small"
              variant="outlined"
              sx={{ width: 90 }}
            />
          )
        ) : (
          <Typography variant="body2" color="text.secondary" align="center">—</Typography>
        )}
      </TableCell>

      {/* Remaining hours */}
      <TableCell align="center" sx={{ minWidth: 90 }}>
        {rowProject ? (
          <Typography
            variant="body2"
            fontWeight={600}
            color={remaining !== null && remaining !== undefined && remaining < 0 ? 'error.main' : 'text.primary'}
          >
            {remaining !== null && remaining !== undefined ? remaining.toFixed(2) : '—'}
          </Typography>
        ) : (
          <Typography variant="body2" color="text.secondary" align="center">—</Typography>
        )}
      </TableCell>

      {/* Notes */}
      <TableCell sx={{ minWidth: 120 }}>
        {readOnly ? (
          <Typography variant="body2" color="text.secondary" noWrap>
            {line.notes || ''}
          </Typography>
        ) : (
          <TextField
            value={line.notes || ''}
            onChange={handleNotesChange}
            placeholder="Notes..."
            size="small"
            variant="outlined"
            inputProps={{
              'aria-label': `Notes for ${taskLabel}`,
              maxLength: 1000,
            }}
            sx={{ minWidth: 100 }}
          />
        )}
      </TableCell>

      {/* Actions */}
      <TableCell align="center" sx={{ width: 48 }}>
        {!readOnly && (
          <IconButton
            onClick={handleRemove}
            size="small"
            color="error"
            aria-label={`Remove ${taskLabel}`}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        )}
      </TableCell>
    </TableRow>
  );
}
