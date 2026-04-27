import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AssumptionsSection } from '../../../components/sections/AssumptionsSection/AssumptionsSection';
import { DEFAULT_ASSUMPTIONS } from '../../../data/exampleProject';

describe('AssumptionsSection', () => {
  const defaultProps = {
    assumptions: { ...DEFAULT_ASSUMPTIONS },
    onAssumptionsChange: vi.fn(),
    isOpen: true,
    onToggle: vi.fn(),
  };

  it('renders AI factor slider showing 70% at value 0.7', () => {
    render(
      <AssumptionsSection
        {...defaultProps}
        assumptions={{ ...DEFAULT_ASSUMPTIONS, aiFactor: 0.7 }}
      />
    );
    expect(screen.getByText('70%')).toBeInTheDocument();
  });

  it('renders rework buffer slider showing 10% at value 0.10', () => {
    render(
      <AssumptionsSection
        {...defaultProps}
        assumptions={{ ...DEFAULT_ASSUMPTIONS, reworkBuffer: 0.10 }}
      />
    );
    expect(screen.getByText('10%')).toBeInTheDocument();
  });

  it('changing hours per day calls onAssumptionsChange with correct value', () => {
    const onAssumptionsChange = vi.fn();
    render(
      <AssumptionsSection {...defaultProps} onAssumptionsChange={onAssumptionsChange} />
    );

    const input = screen.getByRole('spinbutton', { name: /hours per day/i });
    fireEvent.change(input, { target: { value: '8' } });

    expect(onAssumptionsChange).toHaveBeenCalledWith('hoursPerDay', 8);
  });

  it('changing AI factor slider calls onAssumptionsChange', () => {
    const onAssumptionsChange = vi.fn();
    render(
      <AssumptionsSection {...defaultProps} onAssumptionsChange={onAssumptionsChange} />
    );

    const slider = screen.getByRole('slider', { name: /ai acceleration factor/i });
    fireEvent.change(slider, { target: { value: '0.5' } });

    expect(onAssumptionsChange).toHaveBeenCalledWith('aiFactor', 0.5);
  });

  it('changing rework buffer slider calls onAssumptionsChange', () => {
    const onAssumptionsChange = vi.fn();
    render(
      <AssumptionsSection {...defaultProps} onAssumptionsChange={onAssumptionsChange} />
    );

    const slider = screen.getByRole('slider', { name: /rework buffer/i });
    fireEvent.change(slider, { target: { value: '0.25' } });

    expect(onAssumptionsChange).toHaveBeenCalledWith('reworkBuffer', 0.25);
  });
});
