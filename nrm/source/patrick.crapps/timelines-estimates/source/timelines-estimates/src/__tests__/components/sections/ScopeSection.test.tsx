import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ScopeSection } from '../../../components/sections/ScopeSection/ScopeSection';
import { DEFAULT_FORM_STATE } from '../../../data/exampleProject';

describe('ScopeSection', () => {
  const defaultProps = {
    formState: { ...DEFAULT_FORM_STATE },
    dispatch: vi.fn(),
    isOpen: true,
    onToggle: vi.fn(),
  };

  it('renders Number of Screens/Features label', () => {
    render(<ScopeSection {...defaultProps} />);
    expect(screen.getByText('Number of Screens/Features')).toBeInTheDocument();
  });

  it('renders Number of API Endpoints label', () => {
    render(<ScopeSection {...defaultProps} />);
    expect(screen.getByText('Number of API Endpoints')).toBeInTheDocument();
  });

  it('renders Project Complexity label', () => {
    render(<ScopeSection {...defaultProps} />);
    expect(screen.getByText('Project Complexity')).toBeInTheDocument();
  });

  it('screens select has 5 options', () => {
    render(<ScopeSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /screens\/features/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(5);
  });

  it('endpoints select has 5 options', () => {
    render(<ScopeSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /api endpoints/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(5);
  });

  it('complexity select has 4 options', () => {
    render(<ScopeSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /project complexity/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('changing screens dispatches SET_FIELD action', () => {
    const dispatch = vi.fn();
    render(<ScopeSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /screens\/features/i });
    fireEvent.change(select, { target: { value: 'large' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'screens',
      value: 'large',
    });
  });

  it('changing endpoints dispatches SET_FIELD action', () => {
    const dispatch = vi.fn();
    render(<ScopeSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /api endpoints/i });
    fireEvent.change(select, { target: { value: 'large' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'endpoints',
      value: 'large',
    });
  });

  it('changing complexity dispatches SET_FIELD action', () => {
    const dispatch = vi.fn();
    render(<ScopeSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /project complexity/i });
    fireEvent.change(select, { target: { value: 'complex' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'complexity',
      value: 'complex',
    });
  });
});
