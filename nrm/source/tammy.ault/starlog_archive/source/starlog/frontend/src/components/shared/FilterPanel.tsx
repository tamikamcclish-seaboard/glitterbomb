import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import Drawer from '@mui/material/Drawer';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import FilterListIcon from '@mui/icons-material/FilterList';
import FilterListOffIcon from '@mui/icons-material/FilterListOff';
import ClearAllIcon from '@mui/icons-material/ClearAll';
import type { FilterConfig } from '../../types';

interface FilterPanelProps {
  filters: FilterConfig[];
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
  onApply: () => void;
  onClear: () => void;
}

export function FilterPanel({ filters, values, onChange, onApply, onClear }: FilterPanelProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [expanded, setExpanded] = useState(!isMobile);

  const filterContent = (
    <>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 2,
          alignItems: 'flex-end',
        }}
      >
        {filters.map((filter) => (
          <FilterField
            key={filter.key}
            config={filter}
            value={values[filter.key]}
            onChange={(val) => onChange(filter.key, val)}
          />
        ))}
      </Box>

      <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
        <Button variant="contained" color="primary" onClick={onApply} size="small">
          Apply Filters
        </Button>
        <Button
          variant="outlined"
          color="primary"
          onClick={() => {
            onClear();
            if (isMobile) setExpanded(false);
          }}
          size="small"
          startIcon={<ClearAllIcon />}
        >
          Clear All
        </Button>
      </Box>
    </>
  );

  if (isMobile) {
    return (
      <>
        <Button
          variant="outlined"
          color="primary"
          onClick={() => setExpanded(true)}
          startIcon={<FilterListIcon />}
          size="small"
          sx={{ mb: 2 }}
        >
          Filters
        </Button>
        <Drawer
          anchor="left"
          open={expanded}
          onClose={() => setExpanded(false)}
          PaperProps={{ sx: { width: 300, p: 2 } }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h4" component="h2">
              Filters
            </Typography>
            <IconButton
              onClick={() => setExpanded(false)}
              aria-label="Close filters"
              size="small"
            >
              <FilterListOffIcon />
            </IconButton>
          </Box>
          {filterContent}
        </Drawer>
      </>
    );
  }

  return (
    <Paper
      elevation={1}
      sx={{
        p: 2,
        mb: 2,
        backgroundColor: 'background.paper',
        borderLeft: expanded ? `3px solid ${theme.palette.primary.main}` : '3px solid transparent',
        transition: 'border-color 0.2s ease',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: expanded ? 2 : 0 }}>
        <Typography variant="h4" component="h2">
          Filters
        </Typography>
        <IconButton
          onClick={() => setExpanded((prev) => !prev)}
          aria-label={expanded ? 'Collapse filters' : 'Expand filters'}
          aria-expanded={expanded}
          size="small"
        >
          {expanded ? <FilterListOffIcon /> : <FilterListIcon />}
        </IconButton>
      </Box>

      <Collapse in={expanded}>
        {filterContent}
      </Collapse>
    </Paper>
  );
}

interface FilterFieldProps {
  config: FilterConfig;
  value: unknown;
  onChange: (value: unknown) => void;
}

function FilterField({ config, value, onChange }: FilterFieldProps) {
  const { key, label, type, options } = config;

  switch (type) {
    case 'select':
      return (
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel id={`filter-${key}-label`}>{label}</InputLabel>
          <Select
            labelId={`filter-${key}-label`}
            id={`filter-${key}`}
            value={(value as string) ?? ''}
            label={label}
            onChange={(e) => onChange(e.target.value)}
          >
            <MenuItem value="">
              <em>All</em>
            </MenuItem>
            {options?.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      );

    case 'multiSelect':
      return (
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel id={`filter-${key}-label`}>{label}</InputLabel>
          <Select
            labelId={`filter-${key}-label`}
            id={`filter-${key}`}
            multiple
            value={Array.isArray(value) ? value : []}
            label={label}
            onChange={(e) => onChange(e.target.value)}
            renderValue={(selected) => {
              const selectedArr = selected as string[];
              return selectedArr
                .map((v) => options?.find((o) => o.value === v)?.label ?? v)
                .join(', ');
            }}
          >
            {options?.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      );

    case 'dateRange': {
      const range = (value as { start: string; end: string }) ?? { start: '', end: '' };
      return (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
          <TextField
            id={`filter-${key}-start`}
            label={`${label} From`}
            type="date"
            size="small"
            value={range.start}
            onChange={(e) => onChange({ ...range, start: e.target.value })}
            InputLabelProps={{ shrink: true }}
            sx={{ width: 155 }}
          />
          <TextField
            id={`filter-${key}-end`}
            label={`${label} To`}
            type="date"
            size="small"
            value={range.end}
            onChange={(e) => onChange({ ...range, end: e.target.value })}
            InputLabelProps={{ shrink: true }}
            sx={{ width: 155 }}
          />
        </Box>
      );
    }

    case 'text':
      return (
        <TextField
          id={`filter-${key}`}
          label={label}
          size="small"
          value={(value as string) ?? ''}
          onChange={(e) => onChange(e.target.value)}
          sx={{ minWidth: 160 }}
        />
      );

    default:
      return null;
  }
}
