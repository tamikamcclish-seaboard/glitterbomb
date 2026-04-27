import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ProjectIdentitySection } from '../../../components/sections/ProjectIdentitySection/ProjectIdentitySection';
import { DEFAULT_FORM_STATE } from '../../../data/exampleProject';

describe('ProjectIdentitySection', () => {
  const defaultProps = {
    formState: { ...DEFAULT_FORM_STATE },
    dispatch: vi.fn(),
    isOpen: true,
    onToggle: vi.fn(),
  };

  it('renders Project Name label', () => {
    render(<ProjectIdentitySection {...defaultProps} />);
    expect(screen.getByText('Project Name')).toBeInTheDocument();
  });

  it('renders Project Description label', () => {
    render(<ProjectIdentitySection {...defaultProps} />);
    expect(screen.getByText('Project Description')).toBeInTheDocument();
  });

  it('renders Project Date label', () => {
    render(<ProjectIdentitySection {...defaultProps} />);
    expect(screen.getByText('Project Date')).toBeInTheDocument();
  });

  it('Project Name input has maxLength 100', () => {
    render(<ProjectIdentitySection {...defaultProps} />);
    const input = screen.getByRole('textbox', { name: /project name/i });
    expect(input).toHaveAttribute('maxLength', '100');
  });

  it('Project Description textarea has maxLength 500', () => {
    render(<ProjectIdentitySection {...defaultProps} />);
    const textarea = screen.getByRole('textbox', { name: /project description/i });
    expect(textarea).toHaveAttribute('maxLength', '500');
  });

  it('changing Project Name dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<ProjectIdentitySection {...defaultProps} dispatch={dispatch} />);

    const input = screen.getByRole('textbox', { name: /project name/i });
    fireEvent.change(input, { target: { value: 'My Project' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'projectName',
      value: 'My Project',
    });
  });

  it('changing Project Description dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<ProjectIdentitySection {...defaultProps} dispatch={dispatch} />);

    const textarea = screen.getByRole('textbox', { name: /project description/i });
    fireEvent.change(textarea, { target: { value: 'A description' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'projectDescription',
      value: 'A description',
    });
  });

  it('changing Project Date dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<ProjectIdentitySection {...defaultProps} dispatch={dispatch} />);

    const dateInput = document.getElementById('projectDate') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '2026-06-15' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'projectDate',
      value: '2026-06-15',
    });
  });
});
