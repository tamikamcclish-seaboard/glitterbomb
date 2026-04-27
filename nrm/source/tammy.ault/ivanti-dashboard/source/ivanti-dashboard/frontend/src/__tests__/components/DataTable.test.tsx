import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import theme from '../../theme';
import DataTable, { ColumnDef } from '../../components/DataTable';

interface TestRow {
  id: string;
  title: string;
  status: string;
  lastUpdated: string;
}

const columns: ColumnDef<TestRow>[] = [
  { accessor: 'id', header: 'ID' },
  { accessor: 'title', header: 'Title' },
  { accessor: 'status', header: 'Status' },
  { accessor: 'lastUpdated', header: 'Last Updated' },
];

const testData: TestRow[] = [
  { id: 'INC-001', title: 'Server outage', status: 'Open', lastUpdated: '2026-04-10T10:00:00Z' },
  { id: 'INC-002', title: 'Email issue', status: 'Closed', lastUpdated: '2026-04-12T14:00:00Z' },
  { id: 'INC-003', title: 'VPN failure', status: 'In Progress', lastUpdated: '2026-04-08T08:00:00Z' },
];

function renderTable(
  props?: Partial<{
    data: TestRow[];
    columns: ColumnDef<TestRow>[];
    defaultSortColumn: string;
    defaultSortDirection: 'asc' | 'desc';
    emptyMessage: string;
  }>,
) {
  return render(
    <ThemeProvider theme={theme}>
      <DataTable
        data={props?.data ?? testData}
        columns={props?.columns ?? columns}
        defaultSortColumn={props?.defaultSortColumn}
        defaultSortDirection={props?.defaultSortDirection}
        emptyMessage={props?.emptyMessage}
      />
    </ThemeProvider>,
  );
}

describe('DataTable', () => {
  it('renders all columns with headers', () => {
    renderTable();
    expect(screen.getByText('ID')).toBeInTheDocument();
    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Last Updated')).toBeInTheDocument();
  });

  it('default sort is applied (desc)', () => {
    renderTable({ defaultSortColumn: 'lastUpdated', defaultSortDirection: 'desc' });
    const rows = screen.getAllByRole('row');
    // rows[0] is header row; data rows start at index 1
    const firstDataRow = rows[1]!;
    const secondDataRow = rows[2]!;
    const thirdDataRow = rows[3]!;

    // Desc by lastUpdated: INC-002 (Apr 12), INC-001 (Apr 10), INC-003 (Apr 8)
    expect(within(firstDataRow).getByText('INC-002')).toBeInTheDocument();
    expect(within(secondDataRow).getByText('INC-001')).toBeInTheDocument();
    expect(within(thirdDataRow).getByText('INC-003')).toBeInTheDocument();
  });

  it('column click toggles sort direction', () => {
    renderTable({ defaultSortColumn: 'lastUpdated', defaultSortDirection: 'desc' });

    // Click "Last Updated" header to toggle to asc
    fireEvent.click(screen.getByText('Last Updated'));

    const rows = screen.getAllByRole('row');
    // Asc by lastUpdated: INC-003 (Apr 8), INC-001 (Apr 10), INC-002 (Apr 12)
    expect(within(rows[1]!).getByText('INC-003')).toBeInTheDocument();
    expect(within(rows[2]!).getByText('INC-001')).toBeInTheDocument();
    expect(within(rows[3]!).getByText('INC-002')).toBeInTheDocument();
  });

  it('aria-sort attribute updates correctly', () => {
    renderTable({ defaultSortColumn: 'lastUpdated', defaultSortDirection: 'desc' });

    // Last Updated column header should have descending aria-sort
    const headers = screen.getAllByRole('columnheader');
    const lastUpdatedHeader = headers.find((h) => h.textContent?.includes('Last Updated'));
    expect(lastUpdatedHeader).toHaveAttribute('aria-sort', 'descending');

    // Click to toggle to asc
    fireEvent.click(screen.getByText('Last Updated'));
    expect(lastUpdatedHeader).toHaveAttribute('aria-sort', 'ascending');
  });

  it('empty state renders message when no data', () => {
    renderTable({ data: [] });
    expect(screen.getByText('No records found')).toBeInTheDocument();
  });

  it('empty state renders custom message', () => {
    renderTable({ data: [], emptyMessage: 'Nothing to display' });
    expect(screen.getByText('Nothing to display')).toBeInTheDocument();
  });

  it('renders data cells with correct values', () => {
    renderTable();
    expect(screen.getByText('INC-001')).toBeInTheDocument();
    expect(screen.getByText('Server outage')).toBeInTheDocument();
    expect(screen.getByText('Email issue')).toBeInTheDocument();
    expect(screen.getByText('VPN failure')).toBeInTheDocument();
  });
});
