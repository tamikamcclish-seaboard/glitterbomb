import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ArchitectureSection } from '../../../components/sections/ArchitectureSection/ArchitectureSection';
import { DEFAULT_FORM_STATE } from '../../../data/exampleProject';

describe('ArchitectureSection', () => {
  const defaultProps = {
    formState: { ...DEFAULT_FORM_STATE },
    dispatch: vi.fn(),
    isOpen: true,
    onToggle: vi.fn(),
  };

  it('renders Frontend label', () => {
    render(<ArchitectureSection {...defaultProps} />);
    expect(screen.getByText('Frontend')).toBeInTheDocument();
  });

  it('renders Backend label', () => {
    render(<ArchitectureSection {...defaultProps} />);
    expect(screen.getByText('Backend')).toBeInTheDocument();
  });

  it('renders Database label', () => {
    render(<ArchitectureSection {...defaultProps} />);
    expect(screen.getByText('Database')).toBeInTheDocument();
  });

  it('renders Authentication label', () => {
    render(<ArchitectureSection {...defaultProps} />);
    expect(screen.getByText('Authentication')).toBeInTheDocument();
  });

  it('renders Authorization label', () => {
    render(<ArchitectureSection {...defaultProps} />);
    expect(screen.getByText('Authorization')).toBeInTheDocument();
  });

  it('frontend select has 4 options', () => {
    render(<ArchitectureSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /frontend/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('backend select has 4 options', () => {
    render(<ArchitectureSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /backend/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('database select has 4 options', () => {
    render(<ArchitectureSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /database/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('auth select has 4 options', () => {
    render(<ArchitectureSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /authentication/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('authz select has 4 options', () => {
    render(<ArchitectureSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /authorization/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('changing frontend dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<ArchitectureSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /frontend/i });
    fireEvent.change(select, { target: { value: 'reactSpaDesignSystem' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'frontend',
      value: 'reactSpaDesignSystem',
    });
  });

  it('changing backend dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<ArchitectureSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /backend/i });
    fireEvent.change(select, { target: { value: 'nodeApi' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'backend',
      value: 'nodeApi',
    });
  });

  it('changing database dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<ArchitectureSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /database/i });
    fireEvent.change(select, { target: { value: 'cosmosDb' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'database',
      value: 'cosmosDb',
    });
  });

  it('changing auth dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<ArchitectureSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /authentication/i });
    fireEvent.change(select, { target: { value: 'oneLogin' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'auth',
      value: 'oneLogin',
    });
  });

  it('changing authz dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<ArchitectureSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /authorization/i });
    fireEvent.change(select, { target: { value: 'rbacFull' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'authz',
      value: 'rbacFull',
    });
  });
});
