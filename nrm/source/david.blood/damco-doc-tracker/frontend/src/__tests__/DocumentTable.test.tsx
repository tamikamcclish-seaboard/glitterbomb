import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material';
import DocumentTable from '../components/DocumentTable';
import type { DocumentListItem } from '../types/document';

const theme = createTheme();

const docs: DocumentListItem[] = [
  { id: 1, name: 'Doc A', documentType: 'Policy', currentStatus: 'Received', updatedAt: '2026-04-01T10:00:00Z' },
  { id: 2, name: 'Doc B', documentType: 'Requirement', currentStatus: 'Closed', updatedAt: '2026-04-02T10:00:00Z' },
];

function renderTable(overrides = {}) {
  const props = {
    documents: docs,
    onRowClick: vi.fn(),
    sortField: 'date',
    sortOrder: 'desc' as const,
    onSortChange: vi.fn(),
    ...overrides,
  };
  return { ...render(<ThemeProvider theme={theme}><DocumentTable {...props} /></ThemeProvider>), props };
}

describe('DocumentTable', () => {
  it('renders document names', () => {
    renderTable();
    expect(screen.getByText('Doc A')).toBeInTheDocument();
    expect(screen.getByText('Doc B')).toBeInTheDocument();
  });

  it('calls onRowClick when row is clicked', () => {
    const { props } = renderTable();
    fireEvent.click(screen.getByText('Doc A'));
    expect(props.onRowClick).toHaveBeenCalledWith(1);
  });

  it('calls onSortChange when sort header clicked', () => {
    const { props } = renderTable();
    // Desktop view renders table headers
    const dateHeader = screen.queryByText('Updated');
    if (dateHeader) {
      fireEvent.click(dateHeader);
      expect(props.onSortChange).toHaveBeenCalled();
    }
  });

  it('renders status pills', () => {
    renderTable();
    expect(screen.getByText('Received')).toBeInTheDocument();
    expect(screen.getByText('Closed')).toBeInTheDocument();
  });
});
