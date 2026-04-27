import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { FilterPanel } from '../../../components/shared/FilterPanel';
import type { FilterConfig } from '../../../types';

const filters: FilterConfig[] = [
  {
    key: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'Draft', label: 'Draft' },
      { value: 'Submitted', label: 'Submitted' },
    ],
  },
  {
    key: 'name',
    label: 'Name',
    type: 'text',
  },
];

describe('FilterPanel', () => {
  it('renders filter inputs based on config', () => {
    render(
      <FilterPanel
        filters={filters}
        values={{}}
        onChange={vi.fn()}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    // Title
    expect(screen.getByText('Filters')).toBeInTheDocument();
    // Select filter label
    expect(screen.getByLabelText('Status')).toBeInTheDocument();
    // Text filter label
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });

  it('Apply button calls onApply', () => {
    const onApply = vi.fn();
    render(
      <FilterPanel
        filters={filters}
        values={{}}
        onChange={vi.fn()}
        onApply={onApply}
        onClear={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Apply Filters' }));
    expect(onApply).toHaveBeenCalledOnce();
  });

  it('Clear button calls onClear', () => {
    const onClear = vi.fn();
    render(
      <FilterPanel
        filters={filters}
        values={{}}
        onChange={vi.fn()}
        onApply={vi.fn()}
        onClear={onClear}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /clear all/i }));
    expect(onClear).toHaveBeenCalledOnce();
  });

  it('text input calls onChange with typed value', () => {
    const onChange = vi.fn();
    render(
      <FilterPanel
        filters={filters}
        values={{}}
        onChange={onChange}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'John' } });
    expect(onChange).toHaveBeenCalledWith('name', 'John');
  });
});
