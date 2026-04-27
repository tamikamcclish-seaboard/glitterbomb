import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ExportDropdown } from '../../../components/shared/ExportDropdown';

describe('ExportDropdown', () => {
  it('renders export button', () => {
    render(<ExportDropdown onExport={vi.fn()} />);

    expect(screen.getByRole('button', { name: /export data/i })).toBeInTheDocument();
    expect(screen.getByText('Export')).toBeInTheDocument();
  });

  it('menu opens on click with CSV, Excel, and PDF options', () => {
    render(<ExportDropdown onExport={vi.fn()} />);

    // Menu should not be visible initially
    expect(screen.queryByText('Export as CSV')).not.toBeInTheDocument();

    // Click the export button
    fireEvent.click(screen.getByRole('button', { name: /export data/i }));

    // All three options visible
    expect(screen.getByText('Export as CSV')).toBeInTheDocument();
    expect(screen.getByText('Export as Excel')).toBeInTheDocument();
    expect(screen.getByText('Export as PDF')).toBeInTheDocument();
  });

  it('option click calls onExport with csv format', () => {
    const onExport = vi.fn();
    render(<ExportDropdown onExport={onExport} />);

    fireEvent.click(screen.getByRole('button', { name: /export data/i }));
    fireEvent.click(screen.getByText('Export as CSV'));

    expect(onExport).toHaveBeenCalledWith('csv');
  });

  it('option click calls onExport with xlsx format', () => {
    const onExport = vi.fn();
    render(<ExportDropdown onExport={onExport} />);

    fireEvent.click(screen.getByRole('button', { name: /export data/i }));
    fireEvent.click(screen.getByText('Export as Excel'));

    expect(onExport).toHaveBeenCalledWith('xlsx');
  });

  it('option click calls onExport with pdf format', () => {
    const onExport = vi.fn();
    render(<ExportDropdown onExport={onExport} />);

    fireEvent.click(screen.getByRole('button', { name: /export data/i }));
    fireEvent.click(screen.getByText('Export as PDF'));

    expect(onExport).toHaveBeenCalledWith('pdf');
  });

  it('button is disabled when disabled prop is true', () => {
    render(<ExportDropdown onExport={vi.fn()} disabled />);

    expect(screen.getByRole('button', { name: /export data/i })).toBeDisabled();
  });
});
