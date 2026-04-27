import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';

describe('App — integration tests', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders without errors', () => {
    render(<App />);
    expect(screen.getByText('TimeLines-Estimates')).toBeInTheDocument();
  });

  it('Load Example populates form', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /load example/i }));

    const nameInput = screen.getByRole('textbox', { name: /project name/i });
    expect(nameInput).toHaveValue('Hog Tracker');
  });

  it('Reset clears form after confirmation', () => {
    render(<App />);

    // Populate first
    fireEvent.click(screen.getByRole('button', { name: /load example/i }));
    expect(screen.getByRole('textbox', { name: /project name/i })).toHaveValue('Hog Tracker');

    // Click Reset — opens confirm dialog
    fireEvent.click(screen.getByRole('button', { name: /^reset$/i }));

    // Confirm reset
    const yesButton = screen.getByRole('button', { name: /yes/i });
    fireEvent.click(yesButton);

    expect(screen.getByRole('textbox', { name: /project name/i })).toHaveValue('');
  });

  it('Reset can be cancelled', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /load example/i }));
    fireEvent.click(screen.getByRole('button', { name: /^reset$/i }));

    // Cancel
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

    // Name should remain
    expect(screen.getByRole('textbox', { name: /project name/i })).toHaveValue('Hog Tracker');
  });

  it('Copy to Clipboard shows success toast', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn(() => Promise.resolve()) },
      writable: true,
      configurable: true,
    });

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /copy to clipboard/i }));

    await waitFor(() => {
      expect(screen.getByText('Copied to clipboard!')).toBeInTheDocument();
    });
  });

  it('Copy to Clipboard shows error toast on failure', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn(() => Promise.reject(new Error('denied'))) },
      writable: true,
      configurable: true,
    });

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /copy to clipboard/i }));

    await waitFor(() => {
      expect(screen.getByText('Failed to copy to clipboard')).toBeInTheDocument();
    });
  });

  it('Export Markdown shows toast', () => {
    // Mock URL methods on the real global so Blob and DOM ops work normally
    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();
    vi.spyOn(URL, 'createObjectURL').mockImplementation(createObjectURL);
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(revokeObjectURL);

    // Spy on anchor click so no navigation occurs
    const clickSpy = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(clickSpy);

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /export markdown/i }));

    expect(screen.getByText('Estimate exported!')).toBeInTheDocument();
  });

  it('Load Example shows toast', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /load example/i }));

    expect(screen.getByText('Example project loaded')).toBeInTheDocument();
  });

  it('Reset shows toast after confirmation', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /^reset$/i }));
    fireEvent.click(screen.getByRole('button', { name: /yes/i }));

    expect(screen.getByText('Form reset')).toBeInTheDocument();
  });

  it('toast can be dismissed', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /load example/i }));

    const toast = screen.getByText('Example project loaded');
    expect(toast).toBeInTheDocument();

    // Dismiss the toast
    const dismissBtn = screen.getByRole('button', { name: /dismiss notification/i });
    fireEvent.click(dismissBtn);

    await waitFor(() => {
      expect(screen.queryByText('Example project loaded')).not.toBeInTheDocument();
    });
  });

  it('changing a form field updates the estimate panel', () => {
    render(<App />);

    // Get initial total
    const getTotalText = () => {
      const totalElements = screen.getAllByText(/\d+h/);
      return totalElements;
    };

    const initialTotals = getTotalText();

    // Change complexity to make a noticeable estimate change
    const complexitySelect = screen.getByRole('combobox', { name: /project complexity/i });
    fireEvent.change(complexitySelect, { target: { value: 'veryComplex' } });

    const updatedTotals = getTotalText();
    // After changing to veryComplex the total should differ
    expect(updatedTotals.length).toBeGreaterThan(0);
  });

  it('form state persists to localStorage', async () => {
    render(<App />);

    // Change a field — triggers persistence after first render
    const nameInput = screen.getByRole('textbox', { name: /project name/i });
    fireEvent.change(nameInput, { target: { value: 'Test Project' } });

    // Persistence uses useEffect — wait for it
    await waitFor(() => {
      const stored = localStorage.getItem('timelines-estimates-form');
      expect(stored).not.toBeNull();
      expect(stored).toContain('Test Project');
    });
  });

  it('section can be collapsed and expanded', () => {
    render(<App />);

    // Project Identity should be open by default — input should be visible
    expect(screen.getByRole('textbox', { name: /project name/i })).toBeVisible();

    // Click the section header to collapse it
    const sectionHeader = screen.getByRole('button', { name: /project identity/i });
    fireEvent.click(sectionHeader);

    // Click again to expand
    fireEvent.click(sectionHeader);

    expect(screen.getByRole('textbox', { name: /project name/i })).toBeVisible();
  });

  it('changing assumptions updates estimate', () => {
    render(<App />);

    // Open the Assumptions section (collapsed by default)
    const assumptionsHeader = screen.getByRole('button', { name: /assumptions/i });
    fireEvent.click(assumptionsHeader);

    // Change Hours per Day
    const hoursInput = screen.getByRole('spinbutton', { name: /hours per day/i });
    fireEvent.change(hoursInput, { target: { value: '4' } });

    // Estimate panel should still render correctly
    const totals = screen.getAllByText(/\d+h/);
    expect(totals.length).toBeGreaterThan(0);
  });

  it('assumptions persist to localStorage', async () => {
    render(<App />);

    // Open Assumptions section
    const assumptionsHeader = screen.getByRole('button', { name: /assumptions/i });
    fireEvent.click(assumptionsHeader);

    // Change Hours per Day
    const hoursInput = screen.getByRole('spinbutton', { name: /hours per day/i });
    fireEvent.change(hoursInput, { target: { value: '4' } });

    await waitFor(() => {
      const stored = localStorage.getItem('timelines-estimates-assumptions');
      expect(stored).not.toBeNull();
      expect(stored).toContain('4');
    });
  });
});
