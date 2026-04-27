import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DeploymentSection } from '../../../components/sections/DeploymentSection/DeploymentSection';
import { DEFAULT_FORM_STATE } from '../../../data/exampleProject';

describe('DeploymentSection', () => {
  const defaultProps = {
    formState: { ...DEFAULT_FORM_STATE },
    dispatch: vi.fn(),
    isOpen: true,
    onToggle: vi.fn(),
  };

  it('renders CI/CD Level label', () => {
    render(<DeploymentSection {...defaultProps} />);
    expect(screen.getByText('CI/CD Level')).toBeInTheDocument();
  });

  it('renders Infrastructure as Code label', () => {
    render(<DeploymentSection {...defaultProps} />);
    expect(screen.getByText('Infrastructure as Code')).toBeInTheDocument();
  });

  it('renders Environments label', () => {
    render(<DeploymentSection {...defaultProps} />);
    expect(screen.getByText('Environments')).toBeInTheDocument();
  });

  it('cicd select has 3 options', () => {
    render(<DeploymentSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /ci\/cd level/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(3);
  });

  it('iac select has 4 options', () => {
    render(<DeploymentSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /infrastructure as code/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('environments select has 4 options', () => {
    render(<DeploymentSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /environments/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('changing cicd dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<DeploymentSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /ci\/cd level/i });
    fireEvent.change(select, { target: { value: 'full' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'cicd',
      value: 'full',
    });
  });

  it('changing iac dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<DeploymentSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /infrastructure as code/i });
    fireEvent.change(select, { target: { value: 'bicep' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'iac',
      value: 'bicep',
    });
  });

  it('changing environments dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<DeploymentSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /environments/i });
    fireEvent.change(select, { target: { value: 'three' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'environments',
      value: 'three',
    });
  });
});
