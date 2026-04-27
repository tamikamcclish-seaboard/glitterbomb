import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import type { MilestoneSummary } from '../../services/projectService';

const STATUS_OPTIONS = ['Open', 'InProgress', 'Resolved', 'Closed'];
const SEVERITY_OPTIONS = ['Critical', 'High', 'Medium', 'Low'];
const PRIORITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'];
const CATEGORY_OPTIONS = ['Bug', 'Task', 'Risk', 'Question'];

interface IssueFiltersProps {
  milestones?: MilestoneSummary[];
}

export default function IssueFilters({ milestones }: IssueFiltersProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const status = searchParams.get('status') ?? '';
  const severity = searchParams.get('severity') ?? '';
  const priority = searchParams.get('priority') ?? '';
  const category = searchParams.get('category') ?? '';
  const milestoneId = searchParams.get('milestoneId') ?? '';
  const search = searchParams.get('search') ?? '';

  const updateParam = (key: string, value: string) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
      return next;
    });
  };

  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => updateParam('search', value), 300);
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const clearFilters = () => setSearchParams(new URLSearchParams());

  const hasFilters = !!(status || severity || priority || category || milestoneId || search);

  return (
    <Box display="flex" flexWrap="wrap" gap={2} mb={2} alignItems="center">
      <FormControl size="small" sx={{ minWidth: 130 }}>
        <InputLabel>Status</InputLabel>
        <Select
          label="Status"
          value={status}
          onChange={e => updateParam('status', e.target.value)}
        >
          <MenuItem value="">All</MenuItem>
          {STATUS_OPTIONS.map(s => (
            <MenuItem key={s} value={s}>{s}</MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ minWidth: 130 }}>
        <InputLabel>Severity</InputLabel>
        <Select
          label="Severity"
          value={severity}
          onChange={e => updateParam('severity', e.target.value)}
        >
          <MenuItem value="">All</MenuItem>
          {SEVERITY_OPTIONS.map(s => (
            <MenuItem key={s} value={s}>{s}</MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ minWidth: 130 }}>
        <InputLabel>Priority</InputLabel>
        <Select
          label="Priority"
          value={priority}
          onChange={e => updateParam('priority', e.target.value)}
        >
          <MenuItem value="">All</MenuItem>
          {PRIORITY_OPTIONS.map(s => (
            <MenuItem key={s} value={s}>{s}</MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ minWidth: 130 }}>
        <InputLabel>Category</InputLabel>
        <Select
          label="Category"
          value={category}
          onChange={e => updateParam('category', e.target.value)}
        >
          <MenuItem value="">All</MenuItem>
          {CATEGORY_OPTIONS.map(s => (
            <MenuItem key={s} value={s}>{s}</MenuItem>
          ))}
        </Select>
      </FormControl>

      {milestones && milestones.length > 0 && (
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Milestone</InputLabel>
          <Select
            label="Milestone"
            value={milestoneId}
            onChange={e => updateParam('milestoneId', e.target.value)}
          >
            <MenuItem value="">All</MenuItem>
            {milestones.map(m => (
              <MenuItem key={m.id} value={String(m.id)}>{m.name}</MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      <TextField
        size="small"
        label="Search"
        defaultValue={search}
        onChange={e => handleSearchChange(e.target.value)}
        sx={{ minWidth: 200 }}
      />

      {hasFilters && (
        <Button variant="text" size="small" onClick={clearFilters}>
          Clear Filters
        </Button>
      )}
    </Box>
  );
}