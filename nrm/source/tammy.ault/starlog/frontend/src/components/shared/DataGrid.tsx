import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Skeleton from '@mui/material/Skeleton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import FirstPageIcon from '@mui/icons-material/FirstPage';
import LastPageIcon from '@mui/icons-material/LastPage';
import type { ColumnDef, SortDirection } from '../../types';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

interface DataGridProps<T extends Record<string, unknown>> {
  columns: ColumnDef<T>[];
  data: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  sortBy?: string;
  sortDirection?: SortDirection;
  onSortChange?: (key: string, direction: SortDirection) => void;
  selectable?: boolean;
  selectedIds?: Set<string | number>;
  onSelectionChange?: (selectedIds: Set<string | number>) => void;
  rowKey?: string;
  loading?: boolean;
}

export function DataGrid<T extends Record<string, unknown>>({
  columns,
  data,
  totalCount,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  sortBy,
  sortDirection,
  onSortChange,
  selectable = false,
  selectedIds,
  onSelectionChange,
  rowKey = 'id',
  loading = false,
}: DataGridProps<T>) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const handleSort = (key: string) => {
    if (!onSortChange) return;
    const newDirection: SortDirection =
      sortBy === key && sortDirection === 'asc' ? 'desc' : 'asc';
    onSortChange(key, newDirection);
  };

  const handleSelectAll = () => {
    if (!onSelectionChange || !selectedIds) return;
    const allIds = data.map((row) => row[rowKey] as string | number);
    const allSelected = allIds.every((id) => selectedIds.has(id));
    if (allSelected) {
      const next = new Set(selectedIds);
      allIds.forEach((id) => next.delete(id));
      onSelectionChange(next);
    } else {
      const next = new Set(selectedIds);
      allIds.forEach((id) => next.add(id));
      onSelectionChange(next);
    }
  };

  const handleSelectRow = (id: string | number) => {
    if (!onSelectionChange || !selectedIds) return;
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onSelectionChange(next);
  };

  const allSelected =
    data.length > 0 &&
    selectedIds !== undefined &&
    data.every((row) => selectedIds.has(row[rowKey] as string | number));

  const someSelected =
    selectedIds !== undefined &&
    data.some((row) => selectedIds.has(row[rowKey] as string | number)) &&
    !allSelected;

  return (
    <Paper elevation={1} sx={{ overflow: 'hidden' }}>
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table size="small" aria-label="data grid">
          <TableHead
            sx={{
              '& .MuiTableCell-head': {
                backgroundColor: '#02519B',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              },
              '& .MuiTableSortLabel-root': {
                color: '#FFFFFF',
                '&:hover': { color: 'rgba(255,255,255,0.8)' },
                '&.Mui-active': {
                  color: '#FFFFFF',
                  fontWeight: 900,
                  '& .MuiTableSortLabel-icon': { color: '#FFFFFF' },
                },
              },
            }}
          >
            <TableRow>
              {selectable && (
                <TableCell padding="checkbox">
                  <Checkbox
                    indeterminate={someSelected}
                    checked={allSelected}
                    onChange={handleSelectAll}
                    inputProps={{ 'aria-label': 'Select all rows' }}
                  />
                </TableCell>
              )}
              {columns.map((col) => (
                <TableCell
                  key={col.key}
                  sx={{ width: col.width }}
                  sortDirection={sortBy === col.key ? sortDirection : false}
                  aria-sort={
                    col.sortable && sortBy === col.key
                      ? sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
                  {col.sortable && onSortChange ? (
                    <TableSortLabel
                      active={sortBy === col.key}
                      direction={sortBy === col.key ? sortDirection : 'asc'}
                      onClick={() => handleSort(col.key)}
                    >
                      {col.label}
                    </TableSortLabel>
                  ) : (
                    col.label
                  )}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading
              ? Array.from({ length: pageSize }, (_, i) => (
                  <TableRow key={`skeleton-${i}`}>
                    {selectable && (
                      <TableCell padding="checkbox">
                        <Skeleton variant="rectangular" width={20} height={20} />
                      </TableCell>
                    )}
                    {columns.map((col) => (
                      <TableCell key={col.key}>
                        <Skeleton variant="text" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : data.map((row, rowIndex) => {
                  const id = row[rowKey] as string | number;
                  const isSelected = selectedIds?.has(id) ?? false;
                  return (
                    <TableRow
                      key={id ?? rowIndex}
                      hover
                      selected={isSelected}
                      sx={{
                        backgroundColor: rowIndex % 2 === 1 ? 'rgba(2, 81, 155, 0.02)' : 'transparent',
                        '&:hover': { backgroundColor: 'rgba(2, 81, 155, 0.04)' },
                      }}
                    >
                      {selectable && (
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={isSelected}
                            onChange={() => handleSelectRow(id)}
                            inputProps={{ 'aria-label': `Select row ${rowIndex + 1}` }}
                          />
                        </TableCell>
                      )}
                      {columns.map((col) => (
                        <TableCell key={col.key}>
                          {col.render
                            ? col.render(row[col.key], row)
                            : (row[col.key] as ReactNode)}
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })}
            {!loading && data.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  align="center"
                  sx={{ py: 4 }}
                >
                  <Typography variant="body2" color="text.secondary">
                    No data available
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 2,
          px: 2,
          py: 1,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Rows per page:
          </Typography>
          <Select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange?.(e.target.value as number);
              onPageChange(1);
            }}
            size="small"
            variant="standard"
            aria-label="Rows per page"
          >
            {PAGE_SIZE_OPTIONS.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </Select>
        </Box>

        <Typography variant="body2" color="text.secondary">
          {totalCount === 0
            ? '0 of 0'
            : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, totalCount)} of ${totalCount}`}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <IconButton
            onClick={() => onPageChange(1)}
            disabled={page <= 1}
            aria-label="First page"
            size="small"
          >
            <FirstPageIcon />
          </IconButton>
          <IconButton
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
            size="small"
          >
            <ChevronLeftIcon />
          </IconButton>
          <IconButton
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Next page"
            size="small"
          >
            <ChevronRightIcon />
          </IconButton>
          <IconButton
            onClick={() => onPageChange(totalPages)}
            disabled={page >= totalPages}
            aria-label="Last page"
            size="small"
          >
            <LastPageIcon />
          </IconButton>
        </Box>
      </Box>
    </Paper>
  );
}
