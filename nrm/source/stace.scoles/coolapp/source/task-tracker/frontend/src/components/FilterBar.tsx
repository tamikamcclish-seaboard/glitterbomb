import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Chip,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  OutlinedInput,
  Select,
  TextField,
  type SelectChangeEvent,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearAllIcon from '@mui/icons-material/ClearAll';
import type { TaskFilters, TeamMember } from '../types/task';

interface FilterBarProps {
  filters: TaskFilters;
  onFiltersChange: (filters: TaskFilters) => void;
  users: TeamMember[];
}

const STATUS_OPTIONS = ['To Do', 'In Progress', 'Done'];
const PRIORITY_OPTIONS = ['High', 'Medium', 'Low'];
const SORT_OPTIONS = [
  { value: 'created_at:desc', label: 'Newest first' },
  { value: 'priority:asc', label: 'Priority (High → Low)' },
  { value: 'priority:desc', label: 'Priority (Low → High)' },
  { value: 'due_date:asc', label: 'Due date (soonest)' },
  { value: 'status:asc', label: 'Status' },
];

export default function FilterBar({ filters, onFiltersChange, users }: FilterBarProps) {
  const [searchText, setSearchText] = useState(filters.search ?? '');

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (filters.search ?? '')) {
        onFiltersChange({ ...filters, search: searchText || undefined });
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchText]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMultiSelect = (field: 'status' | 'assignee' | 'priority') => (
    event: SelectChangeEvent<string[]>,
  ) => {
    const value = event.target.value;
    const arr = typeof value === 'string' ? value.split(',') : value;
    onFiltersChange({ ...filters, [field]: arr.length ? arr : undefined });
  };

  const handleSort = (event: SelectChangeEvent) => {
    const [sortBy, sortOrder] = event.target.value.split(':');
    onFiltersChange({ ...filters, sortBy, sortOrder: sortOrder as 'asc' | 'desc' });
  };

  const clearAll = () => {
    setSearchText('');
    onFiltersChange({});
  };

  const currentSort = filters.sortBy
    ? `${filters.sortBy}:${filters.sortOrder ?? 'desc'}`
    : 'created_at:desc';

  const hasFilters =
    searchText ||
    (filters.status?.length ?? 0) > 0 ||
    (filters.assignee?.length ?? 0) > 0 ||
    (filters.priority?.length ?? 0) > 0 ||
    currentSort !== 'created_at:desc';

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 2,
        mb: 3,
        alignItems: 'center',
      }}
    >
      <TextField
        size="small"
        placeholder="Search tasks…"
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        aria-label="Search tasks"
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
        sx={{ minWidth: 200, flexGrow: 1, maxWidth: 320 }}
      />

      <FormControl size="small" sx={{ minWidth: 150 }}>
        <InputLabel id="filter-status-label">Status</InputLabel>
        <Select
          labelId="filter-status-label"
          multiple
          value={filters.status ?? []}
          onChange={handleMultiSelect('status')}
          input={<OutlinedInput label="Status" />}
          renderValue={(selected) => (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {selected.map((v) => (
                <Chip key={v} label={v} size="small" />
              ))}
            </Box>
          )}
        >
          {STATUS_OPTIONS.map((opt) => (
            <MenuItem key={opt} value={opt}>
              {opt}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ minWidth: 150 }}>
        <InputLabel id="filter-assignee-label">Assignee</InputLabel>
        <Select
          labelId="filter-assignee-label"
          multiple
          value={filters.assignee ?? []}
          onChange={handleMultiSelect('assignee')}
          input={<OutlinedInput label="Assignee" />}
          renderValue={(selected) => (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {selected.map((v) => (
                <Chip key={v} label={v} size="small" />
              ))}
            </Box>
          )}
        >
          {users.map((u) => (
            <MenuItem key={u.email} value={u.name}>
              {u.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ minWidth: 150 }}>
        <InputLabel id="filter-priority-label">Priority</InputLabel>
        <Select
          labelId="filter-priority-label"
          multiple
          value={filters.priority ?? []}
          onChange={handleMultiSelect('priority')}
          input={<OutlinedInput label="Priority" />}
          renderValue={(selected) => (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {selected.map((v) => (
                <Chip key={v} label={v} size="small" />
              ))}
            </Box>
          )}
        >
          {PRIORITY_OPTIONS.map((opt) => (
            <MenuItem key={opt} value={opt}>
              {opt}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ minWidth: 180 }}>
        <InputLabel id="filter-sort-label">Sort by</InputLabel>
        <Select
          labelId="filter-sort-label"
          value={currentSort}
          onChange={handleSort}
          input={<OutlinedInput label="Sort by" />}
        >
          {SORT_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {hasFilters && (
        <Button
          variant="outlined"
          color="secondary"
          size="small"
          startIcon={<ClearAllIcon />}
          onClick={clearAll}
          aria-label="Clear all filters"
        >
          Clear
        </Button>
      )}
    </Box>
  );
}
