import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';
import SaveIcon from '@mui/icons-material/Save';
import SendIcon from '@mui/icons-material/Send';
import { useAuth } from '../../auth/useAuth';
import {
  useTimeEntry,
  useUpsertTimeEntry,
  useSubmitTimeEntry,
  usePrepopulate,
} from '../../api/hooks/useTimeEntry';
import { useProjects } from '../../api/hooks/useProjects';
import { useUpdateProject } from '../../api/hooks/useAdminProjects';
import { useTasks } from '../../api/hooks/useTasks';
import { WeekSelector } from '../dashboard/WeekSelector';
import { StatusChip, LoadingSkeleton, useToast } from '../shared';
import { WeeklyGrid } from './WeeklyGrid';
import { SubmitConfirmDialog } from './SubmitConfirmDialog';
import type { TimeEntryLine, TimeEntryRequest } from '../../types';

const AUTOSAVE_DELAY_MS = 2000;

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatWeekStart(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function computeTotal(lines: TimeEntryLine[]): number {
  return lines.reduce(
    (sum, l) => sum + (l.monday || 0) + (l.tuesday || 0) + (l.wednesday || 0) + (l.thursday || 0) + (l.friday || 0),
    0,
  );
}

function linesToRequest(weekStart: Date, lines: TimeEntryLine[]): TimeEntryRequest {
  return {
    weekStartDate: formatWeekStart(weekStart),
    lines: lines.map((l) => ({
      id: l.id || undefined,
      taskItemId: l.taskItemId,
      monday: l.monday,
      tuesday: l.tuesday,
      wednesday: l.wednesday,
      thursday: l.thursday,
      friday: l.friday,
      notes: l.notes,
    })),
  };
}

export function TimeEntryPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [selectedWeek, setSelectedWeek] = useState(() => getMonday(new Date()));
  const [lines, setLines] = useState<TimeEntryLine[]>([]);
  const [entryId, setEntryId] = useState<number>(0);
  const [entryStatus, setEntryStatus] = useState<string>('Draft');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);

  const { data: entry, isLoading: entryLoading, error: entryError } = useTimeEntry(selectedWeek);
  const { data: prepopData, refetch: fetchPrepopulate } = usePrepopulate(selectedWeek);
  const { upsert, isLoading: isSaving } = useUpsertTimeEntry();
  const { submit, isLoading: isSubmitting } = useSubmitTimeEntry();
  const { data: projects, refetch: refetchProjects } = useProjects();
  const { data: tasks } = useTasks();
  const { mutate: updateProject } = useUpdateProject();

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const linesRef = useRef<TimeEntryLine[]>(lines);
  linesRef.current = lines;

  const isReadOnly = entryStatus === 'Submitted' || entryStatus === 'Approved';
  const totalHours = useMemo(() => computeTotal(lines), [lines]);

  // Initialize lines from fetched entry or prepopulate
  useEffect(() => {
    if (entryLoading) {
      setHasInitialized(false);
      return;
    }

    if (entry && entry.lines.length > 0) {
      setLines(entry.lines);
      setEntryId(entry.id);
      setEntryStatus(entry.status);
      setHasInitialized(true);
    } else {
      // No existing entry — trigger prepopulate
      setEntryId(0);
      setEntryStatus('Draft');
      setLines([]);
      fetchPrepopulate();
    }
  }, [entry, entryLoading, fetchPrepopulate]);

  // Apply prepopulated data when it arrives (only if no existing entry)
  useEffect(() => {
    if (!hasInitialized && !entryLoading && prepopData && prepopData.lines.length > 0 && lines.length === 0) {
      setLines(prepopData.lines);
      setEntryId(prepopData.id || 0);
      setHasInitialized(true);
    }
  }, [prepopData, hasInitialized, entryLoading, lines.length]);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  // Auto-save (debounced)
  const scheduleAutoSave = useCallback(
    (updatedLines: TimeEntryLine[]) => {
      if (isReadOnly) return;

      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        try {
          const request = linesToRequest(selectedWeek, updatedLines);
          const result = await upsert(request);
          setEntryId(result.id);
          setEntryStatus(result.status);
          showToast('Draft saved', 'info');
        } catch {
          showToast('Failed to auto-save draft', 'error');
        }
      }, AUTOSAVE_DELAY_MS);
    },
    [isReadOnly, selectedWeek, upsert, showToast],
  );

  const handleLinesChange = useCallback(
    (updatedLines: TimeEntryLine[]) => {
      setLines(updatedLines);
      scheduleAutoSave(updatedLines);
    },
    [scheduleAutoSave],
  );

  const handleAllocatedHoursChange = useCallback(
    async (projectId: number, allocatedHours: number | null) => {
      const project = projects.find((p) => p.id === projectId);
      if (!project) return;
      try {
        await updateProject({ id: projectId, data: { name: project.name, allocatedHours } });
        refetchProjects();
      } catch {
        showToast('Failed to update allocated hours', 'error');
      }
    },
    [projects, updateProject, refetchProjects, showToast],
  );

  const handleSaveDraft = useCallback(async () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    try {
      const request = linesToRequest(selectedWeek, linesRef.current);
      const result = await upsert(request);
      setEntryId(result.id);
      setEntryStatus(result.status);
      showToast('Draft saved', 'success');
    } catch {
      showToast('Failed to save draft', 'error');
    }
  }, [selectedWeek, upsert, showToast]);

  const handleSubmitClick = useCallback(() => {
    setConfirmOpen(true);
  }, []);

  const handleSubmitConfirm = useCallback(async () => {
    setConfirmOpen(false);

    // Save first if needed, then submit
    let currentId = entryId;
    if (currentId === 0) {
      try {
        const request = linesToRequest(selectedWeek, linesRef.current);
        const result = await upsert(request);
        currentId = result.id;
      } catch {
        showToast('Failed to save before submitting', 'error');
        return;
      }
    }

    try {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      const result = await submit(currentId);
      setEntryId(result.id);
      setEntryStatus(result.status);
      showToast('Time entry submitted successfully!', 'success');
    } catch {
      showToast('Failed to submit time entry', 'error');
    }
  }, [entryId, selectedWeek, upsert, submit, showToast]);

  const handleSubmitCancel = useCallback(() => {
    setConfirmOpen(false);
  }, []);

  // Loading state
  if (entryLoading) {
    return (
      <Box sx={{ p: 3 }}>
        <Box sx={{ mb: 3 }}>
          <LoadingSkeleton variant="card" />
        </Box>
        <LoadingSkeleton variant="table" count={6} />
      </Box>
    );
  }

  // Error state
  if (entryError) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{entryError}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
          mb: 3,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="h1">Time Entry</Typography>
          <StatusChip status={entryStatus as 'Draft' | 'Submitted' | 'Approved'} />
        </Box>
        <WeekSelector selectedWeek={selectedWeek} onWeekChange={setSelectedWeek} />
      </Box>

      {/* User info */}
      <Box sx={{ display: 'flex', gap: 3, mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          <strong>Name:</strong> {user?.displayName ?? '—'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Role:</strong> {user?.role ?? '—'}
        </Typography>
      </Box>

      {/* Read-only banner */}
      {isReadOnly && (
        <Alert severity="info" sx={{ mb: 2 }}>
          This time entry has been {entryStatus} and cannot be edited.
        </Alert>
      )}

      {/* Project Hours Summary */}
      {(() => {
        const projectIds = [...new Set(
          lines
            .map(l => {
              const task = tasks.find(t => t.id === l.taskItemId);
              return task?.projectId;
            })
            .filter((id): id is number => id != null)
        )];
        const relevantProjects = projects.filter(p => projectIds.includes(p.id));

        if (relevantProjects.length === 0) return null;

        return (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Project Hours</Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              {relevantProjects.map(p => (
                <Paper key={p.id} variant="outlined" sx={{ px: 2, py: 1, minWidth: 200 }}>
                  <Typography variant="body2" fontWeight={600}>{p.name}</Typography>
                  <Box sx={{ display: 'flex', gap: 2, mt: 0.5 }}>
                    <Typography variant="caption" color="text.secondary">
                      Allocated: {p.allocatedHours != null ? p.allocatedHours.toFixed(1) : '—'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Actual: {p.actualHours.toFixed(1)}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        color: p.remainingHours != null && p.remainingHours < 0 ? 'error.main' : 'text.secondary',
                        fontWeight: p.remainingHours != null && p.remainingHours < 0 ? 600 : 400,
                      }}
                    >
                      Remaining: {p.remainingHours != null ? p.remainingHours.toFixed(1) : '—'}
                    </Typography>
                  </Box>
                </Paper>
              ))}
            </Box>
          </Box>
        );
      })()}

      {/* Weekly Grid */}
      <WeeklyGrid
        lines={lines}
        onChange={handleLinesChange}
        onAllocatedHoursChange={handleAllocatedHoursChange}
        readOnly={isReadOnly}
        projects={projects}
        tasks={tasks}
      />

      {/* Action buttons */}
      {!isReadOnly && (
        <Box sx={{ display: 'flex', gap: 2, mt: 3, justifyContent: 'flex-end' }}>
          <Button
            variant="outlined"
            startIcon={<SaveIcon />}
            onClick={handleSaveDraft}
            disabled={isSaving}
          >
            {isSaving ? 'Saving…' : 'Save Draft'}
          </Button>
          <Button
            variant="contained"
            startIcon={<SendIcon />}
            onClick={handleSubmitClick}
            disabled={isSubmitting || isSaving}
          >
            {isSubmitting ? 'Submitting…' : 'Submit'}
          </Button>
        </Box>
      )}

      {/* Submit confirmation dialog */}
      <SubmitConfirmDialog
        open={confirmOpen}
        totalHours={totalHours}
        onConfirm={handleSubmitConfirm}
        onCancel={handleSubmitCancel}
      />
    </Box>
  );
}
