import { useCallback } from 'react';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import AddIcon from '@mui/icons-material/Add';
import type { TimeEntryLine, Project, TaskItem } from '../../types';
import { GridRow } from './GridRow';
import { GridTotals } from './GridTotals';

const COLUMN_HEADERS = ['Task', 'Project/Category', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Total', 'Allocated', 'Remaining', 'Notes', ''];

function createEmptyLine(): TimeEntryLine {
  return {
    id: 0,
    taskItemId: 0,
    monday: 0,
    tuesday: 0,
    wednesday: 0,
    thursday: 0,
    friday: 0,
    notes: null,
  };
}

interface WeeklyGridProps {
  lines: TimeEntryLine[];
  onChange: (lines: TimeEntryLine[]) => void;
  onAllocatedHoursChange: (projectId: number, allocatedHours: number | null) => void;
  readOnly: boolean;
  projects: Project[];
  tasks: TaskItem[];
}

export function WeeklyGrid({
  lines,
  onChange,
  onAllocatedHoursChange,
  readOnly,
  projects,
  tasks,
}: WeeklyGridProps) {
  const handleLineChange = useCallback(
    (index: number, updated: TimeEntryLine) => {
      const next = [...lines];
      next[index] = updated;
      onChange(next);
    },
    [lines, onChange],
  );

  const handleRemove = useCallback(
    (index: number) => {
      const next = lines.filter((_, i) => i !== index);
      onChange(next);
    },
    [lines, onChange],
  );

  const handleAddRow = useCallback(() => {
    onChange([...lines, createEmptyLine()]);
  }, [lines, onChange]);

  return (
    <Box>
      <TableContainer
        component={Paper}
        variant="outlined"
        sx={{
          overflowX: 'auto',
          '& .MuiTableCell-root': { py: 1, px: 1 },
        }}
      >
        <Table size="small" aria-label="Weekly time entry grid">
          <TableHead>
            <TableRow sx={{ backgroundColor: 'primary.main', '& .MuiTableCell-head': { color: '#FFFFFF' } }}>
              {COLUMN_HEADERS.map((header, idx) => (
                <TableCell
                  key={header || `action-${idx}`}
                  align={idx >= 2 && idx <= 9 ? 'center' : 'left'}
                  sx={{
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    ...(idx === 0 && {
                      position: 'sticky',
                      left: 0,
                      zIndex: 2,
                      backgroundColor: 'primary.main',
                    }),
                  }}
                >
                  {header}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {lines.map((line, index) => (
              <GridRow
                key={line.id || `new-${index}`}
                line={line}
                index={index}
                onLineChange={handleLineChange}
                onRemove={handleRemove}
                onAllocatedHoursChange={onAllocatedHoursChange}
                readOnly={readOnly}
                projects={projects}
                tasks={tasks}
              />
            ))}
            <GridTotals lines={lines} />
          </TableBody>
        </Table>
      </TableContainer>

      {!readOnly && (
        <Box sx={{ mt: 1 }}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<AddIcon />}
            onClick={handleAddRow}
            aria-label="Add time entry row"
          >
            Add Row
          </Button>
        </Box>
      )}
    </Box>
  );
}
