import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { IntegrationSection } from '../../../components/sections/IntegrationSection/IntegrationSection';
import { DEFAULT_FORM_STATE } from '../../../data/exampleProject';

describe('IntegrationSection', () => {
  const defaultProps = {
    formState: { ...DEFAULT_FORM_STATE },
    dispatch: vi.fn(),
    isOpen: true,
    onToggle: vi.fn(),
  };

  it('renders Third-Party APIs label', () => {
    render(<IntegrationSection {...defaultProps} />);
    expect(screen.getByText('Third-Party APIs')).toBeInTheDocument();
  });

  it('renders Data Sources label', () => {
    render(<IntegrationSection {...defaultProps} />);
    expect(screen.getByText('Data Sources')).toBeInTheDocument();
  });

  it('renders Real-Time Requirements label', () => {
    render(<IntegrationSection {...defaultProps} />);
    expect(screen.getByText('Real-Time Requirements')).toBeInTheDocument();
  });

  it('thirdPartyApis select has 4 options', () => {
    render(<IntegrationSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /third-party apis/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('dataSources select has 4 options', () => {
    render(<IntegrationSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /data sources/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(4);
  });

  it('realTime select has 3 options', () => {
    render(<IntegrationSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: /real-time requirements/i });
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(3);
  });

  it('changing thirdPartyApis dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<IntegrationSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /third-party apis/i });
    fireEvent.change(select, { target: { value: 'threeFive' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'thirdPartyApis',
      value: 'threeFive',
    });
  });

  it('changing dataSources dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<IntegrationSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /data sources/i });
    fireEvent.change(select, { target: { value: 'oneTwo' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'dataSources',
      value: 'oneTwo',
    });
  });

  it('changing realTime dispatches correct action', () => {
    const dispatch = vi.fn();
    render(<IntegrationSection {...defaultProps} dispatch={dispatch} />);

    const select = screen.getByRole('combobox', { name: /real-time requirements/i });
    fireEvent.change(select, { target: { value: 'webhooks' } });

    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD',
      field: 'realTime',
      value: 'webhooks',
    });
  });
});
