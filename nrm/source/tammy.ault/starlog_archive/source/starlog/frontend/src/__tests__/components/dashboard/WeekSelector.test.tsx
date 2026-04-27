import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { WeekSelector } from '../../../components/dashboard/WeekSelector';

// Fixed Monday date for deterministic tests
const MONDAY = new Date(2026, 2, 16); // March 16, 2026 (Monday)

describe('WeekSelector', () => {
  it('displays the current week range', () => {
    render(<WeekSelector selectedWeek={MONDAY} onWeekChange={vi.fn()} />);

    // Mar 16 – 22, 2026
    expect(screen.getByText(/Mar 16/)).toBeInTheDocument();
    expect(screen.getByText(/22, 2026/)).toBeInTheDocument();
  });

  it('previous button navigates to prior week', () => {
    const onWeekChange = vi.fn();
    render(<WeekSelector selectedWeek={MONDAY} onWeekChange={onWeekChange} />);

    fireEvent.click(screen.getByLabelText('Previous week'));

    expect(onWeekChange).toHaveBeenCalledOnce();
    const newDate = onWeekChange.mock.calls[0][0] as Date;
    // Should be March 9, 2026
    expect(newDate.getDate()).toBe(9);
    expect(newDate.getMonth()).toBe(2); // March
  });

  it('next button navigates to next week', () => {
    const onWeekChange = vi.fn();
    render(<WeekSelector selectedWeek={MONDAY} onWeekChange={onWeekChange} />);

    fireEvent.click(screen.getByLabelText('Next week'));

    expect(onWeekChange).toHaveBeenCalledOnce();
    const newDate = onWeekChange.mock.calls[0][0] as Date;
    // Should be March 23, 2026
    expect(newDate.getDate()).toBe(23);
    expect(newDate.getMonth()).toBe(2); // March
  });

  it('shows Current Week button when not on current week', () => {
    const pastMonday = new Date(2026, 0, 5); // Jan 5, 2026
    render(<WeekSelector selectedWeek={pastMonday} onWeekChange={vi.fn()} />);

    expect(screen.getByText('Current Week')).toBeInTheDocument();
  });
});
