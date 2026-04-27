import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WorkflowSection } from '../../../components/sections/WorkflowSection/WorkflowSection';
import { DEFAULT_FORM_STATE } from '../../../data/exampleProject';

describe('WorkflowSection', () => {
  const defaultProps = {
    formState: { ...DEFAULT_FORM_STATE },
    dispatch: vi.fn(),
    isOpen: true,
    onToggle: vi.fn(),
  };

  const phaseNames = ['Specify', 'Prototype', 'Classify', 'Plan', 'Tasks', 'Implement', 'Release'];

  it('renders all 7 phase checkboxes', () => {
    render(<WorkflowSection {...defaultProps} />);
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(7);
  });

  it.each(phaseNames)('renders %s phase label', (name) => {
    render(<WorkflowSection {...defaultProps} />);
    expect(screen.getByText(name)).toBeInTheDocument();
  });

  it('Implement checkbox has disabled attribute', () => {
    render(<WorkflowSection {...defaultProps} />);
    const implementCheckbox = screen.getByRole('checkbox', { name: /implement/i });
    expect(implementCheckbox).toBeDisabled();
  });

  it('clicking a non-Implement checkbox dispatches toggle action', () => {
    const dispatch = vi.fn();
    render(<WorkflowSection {...defaultProps} dispatch={dispatch} />);

    const specifyCheckbox = screen.getByRole('checkbox', { name: /specify/i });
    fireEvent.click(specifyCheckbox);

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'workflowPhases',
      value: {
        ...DEFAULT_FORM_STATE.workflowPhases,
        specify: false,
      },
    });
  });

  it('Implement checkbox cannot be changed by user interaction', () => {
    render(<WorkflowSection {...defaultProps} />);

    const implementCheckbox = screen.getByRole('checkbox', { name: /implement/i });
    expect(implementCheckbox).toBeDisabled();
    expect(implementCheckbox).toBeChecked();
  });
});
