import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QualitySection } from '../../../components/sections/QualitySection/QualitySection';
import { DEFAULT_FORM_STATE } from '../../../data/exampleProject';

describe('QualitySection', () => {
  const defaultProps = {
    formState: { ...DEFAULT_FORM_STATE },
    dispatch: vi.fn(),
    isOpen: true,
    onToggle: vi.fn(),
  };

  it('renders Testing Depth label', () => {
    render(<QualitySection {...defaultProps} />);
    expect(screen.getByText('Testing Depth')).toBeInTheDocument();
  });

  it('renders Security Audit label', () => {
    render(<QualitySection {...defaultProps} />);
    expect(screen.getByText('Security Audit')).toBeInTheDocument();
  });

  it('renders Accessibility Level label', () => {
    render(<QualitySection {...defaultProps} />);
    expect(screen.getByText('Accessibility Level')).toBeInTheDocument();
  });

  it('testingDepth select has 4 options', () => {
    render(<QualitySection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /testing depth/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('securityAudit select has 4 options', () => {
    render(<QualitySection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /security audit/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('accessibility select has 3 options', () => {
    render(<QualitySection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /accessibility level/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(3);
  });

  it('changing testingDepth dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<QualitySection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /testing depth/i });
    fireEvent.change(select, { target: { value: 'full' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'testingDepth',
      value: 'full',
    });
  });

  it('changing securityAudit dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<QualitySection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /security audit/i });
    fireEvent.change(select, { target: { value: 'fullAudit' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'securityAudit',
      value: 'fullAudit',
    });
  });

  it('changing accessibility dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<QualitySection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /accessibility level/i });
    fireEvent.change(select, { target: { value: 'wcagAa' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'accessibility',
      value: 'wcagAa',
    });
  });
});
