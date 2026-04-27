import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { DataGrid } from '../../../components/shared/DataGrid';
import type { ColumnDef } from '../../../types';

const columns: ColumnDef[] = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'hours', label: 'Hours', sortable: true },
  { key: 'status', label: 'Status' },
];

const data = [
  { id: 1, name: 'Alice', hours: 40, status: 'Approved' },
  { id: 2, name: 'Bob', hours: 35, status: 'Draft' },
];

const baseProps = {
  columns,
  data: data as unknown as Record<string, unknown>[],
  totalCount: 2,
  page: 1,
  pageSize: 10,
  onPageChange: vi.fn(),
};

describe('DataGrid', () => {
  it('renders correct columns and rows', () => {
    render(<DataGrid {...baseProps} />);

    // Column headers
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Hours')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();

    // Row data
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('40')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('35')).toBeInTheDocument();
  });

  it('column header click calls onSortChange', () => {
    const onSortChange = vi.fn();
    render(
      <DataGrid
        {...baseProps}
        sortBy="name"
        sortDirection="asc"
        onSortChange={onSortChange}
      />,
    );

    // Click the "Name" sort label
    fireEvent.click(screen.getByText('Name'));
    // Already sorted by name asc, so should toggle to desc
    expect(onSortChange).toHaveBeenCalledWith('name', 'desc');
  });

  it('pagination controls work', () => {
    const onPageChange = vi.fn();
    render(
      <DataGrid
        {...baseProps}
        totalCount={50}
        page={2}
        pageSize={10}
        onPageChange={onPageChange}
      />,
    );

    // Previous page
    fireEvent.click(screen.getByLabelText('Previous page'));
    expect(onPageChange).toHaveBeenCalledWith(1);

    // Next page
    fireEvent.click(screen.getByLabelText('Next page'));
    expect(onPageChange).toHaveBeenCalledWith(3);

    // First page
    fireEvent.click(screen.getByLabelText('First page'));
    expect(onPageChange).toHaveBeenCalledWith(1);

    // Last page
    fireEvent.click(screen.getByLabelText('Last page'));
    expect(onPageChange).toHaveBeenCalledWith(5);
  });

  it('shows empty state when no data', () => {
    render(
      <DataGrid
        {...baseProps}
        data={[]}
        totalCount={0}
      />,
    );

    expect(screen.getByText('No data available')).toBeInTheDocument();
  });

  it('shows loading skeleton when loading', () => {
    render(
      <DataGrid
        {...baseProps}
        data={[]}
        loading={true}
      />,
    );

    // Skeleton rows rendered — MUI Skeleton components present
    const skeletons = document.querySelectorAll('.MuiSkeleton-root');
    expect(skeletons.length).toBeGreaterThan(0);
    // No actual data rows
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
  });

  it('displays pagination info text', () => {
    render(
      <DataGrid
        {...baseProps}
        totalCount={50}
        page={1}
        pageSize={10}
      />,
    );

    expect(screen.getByText('1–10 of 50')).toBeInTheDocument();
  });
});
