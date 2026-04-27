import { useState, useMemo } from 'react';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableSortLabel from '@mui/material/TableSortLabel';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';

export interface ColumnDef<T> {
  accessor: keyof T | string;
  header: string;
  render?: (value: unknown, row: T) => React.ReactNode;
  sortable?: boolean;
}

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  defaultSortColumn?: string;
  defaultSortDirection?: 'asc' | 'desc';
  emptyMessage?: string;
}

interface SortState {
  column: string;
  direction: 'asc' | 'desc';
}

function getNestedValue<T>(row: T, accessor: keyof T | string): unknown {
  return (row as Record<string, unknown>)[accessor as string];
}

function compareValues(a: unknown, b: unknown, direction: 'asc' | 'desc'): number {
  const multiplier = direction === 'asc' ? 1 : -1;

  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;

  // Date strings (ISO format)
  if (typeof a === 'string' && typeof b === 'string') {
    const dateA = Date.parse(a);
    const dateB = Date.parse(b);
    if (!isNaN(dateA) && !isNaN(dateB)) {
      return (dateA - dateB) * multiplier;
    }
    return a.localeCompare(b, undefined, { sensitivity: 'base' }) * multiplier;
  }

  if (typeof a === 'number' && typeof b === 'number') {
    return (a - b) * multiplier;
  }

  return String(a).localeCompare(String(b), undefined, { sensitivity: 'base' }) * multiplier;
}

export default function DataTable<T>({
  data,
  columns,
  defaultSortColumn,
  defaultSortDirection = 'desc',
  emptyMessage = 'No records found',
}: DataTableProps<T>) {
  const isMobile = useMediaQuery('(max-width:899px)');

  const [sort, setSort] = useState<SortState>({
    column: defaultSortColumn ?? '',
    direction: defaultSortDirection,
  });

  const handleSort = (column: string) => {
    setSort((prev) => ({
      column,
      direction: prev.column === column && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const sortedData = useMemo(() => {
    if (!sort.column) return data;
    return [...data].sort((a, b) => {
      const valA = getNestedValue(a, sort.column);
      const valB = getNestedValue(b, sort.column);
      return compareValues(valA, valB, sort.direction);
    });
  }, [data, sort.column, sort.direction]);

  if (data.length === 0) {
    return (
      <Typography variant="body1" sx={{ p: 3, textAlign: 'center' }}>
        {emptyMessage}
      </Typography>
    );
  }

  if (isMobile) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {sortedData.map((row, rowIndex) => (
          <Card key={rowIndex} variant="outlined">
            <CardContent>
              {columns.map((col) => {
                const value = getNestedValue(row, col.accessor);
                return (
                  <Box key={String(col.accessor)} sx={{ mb: 1 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      component="span"
                    >
                      {col.header}:{' '}
                    </Typography>
                    <Typography variant="body2" component="span">
                      {col.render ? col.render(value, row) : String(value ?? '')}
                    </Typography>
                  </Box>
                );
              })}
            </CardContent>
          </Card>
        ))}
      </Box>
    );
  }

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table>
        <TableHead>
          <TableRow>
            {columns.map((col) => {
              const isSortable = col.sortable !== false;
              const isActive = sort.column === String(col.accessor);
              return (
                <TableCell
                  key={String(col.accessor)}
                  component="th"
                  scope="col"
                  sortDirection={isActive ? sort.direction : false}
                  aria-sort={
                    isActive
                      ? sort.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
                  {isSortable ? (
                    <TableSortLabel
                      active={isActive}
                      direction={isActive ? sort.direction : 'asc'}
                      onClick={() => handleSort(String(col.accessor))}
                    >
                      {col.header}
                    </TableSortLabel>
                  ) : (
                    col.header
                  )}
                </TableCell>
              );
            })}
          </TableRow>
        </TableHead>
        <TableBody>
          {sortedData.map((row, rowIndex) => (
            <TableRow
              key={rowIndex}
              sx={{
                '&:hover': {
                  backgroundColor: 'action.hover',
                },
              }}
            >
              {columns.map((col) => {
                const value = getNestedValue(row, col.accessor);
                return (
                  <TableCell key={String(col.accessor)}>
                    {col.render ? col.render(value, row) : String(value ?? '')}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}
