import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DocumentationSection } from '../../../components/sections/DocumentationSection/DocumentationSection';
import { DEFAULT_FORM_STATE } from '../../../data/exampleProject';

describe('DocumentationSection', () => {
  const defaultProps = {
    formState: { ...DEFAULT_FORM_STATE },
    dispatch: vi.fn(),
    isOpen: true,
    onToggle: vi.fn(),
  };

  it('renders Documentation Level label', () => {
    render(<DocumentationSection {...defaultProps} />);
    expect(screen.getByText('Documentation Level')).toBeInTheDocument();
  });

  it('docLevel select has 4 options', () => {
    render(<DocumentationSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /documentation level/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('changing docLevel dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<DocumentationSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /documentation level/i });
    fireEvent.change(select, { target: { value: 'comprehensive' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'docLevel',
      value: 'comprehensive',
    });
  });
});
