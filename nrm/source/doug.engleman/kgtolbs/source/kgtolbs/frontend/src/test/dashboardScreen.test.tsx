// T12 — ConversionCalculator widget tests (embedded in DashboardScreen).
// Verifies: real-time kg→lb conversion, all 3 precision modes, invalid input guard.

import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('ConversionCalculator', () => {
  it('shows a dash when the input is empty', () => {
    render(<App />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('typing 12.5 at full precision shows a non-dash lbs result', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByRole('spinbutton', { name: /weight in kilograms/i });
    await user.type(input, '12.5');
    // Default precision is 'full' — result must start with "27.5"
    const resultBox = screen.getByText(/^27\.5/);
    expect(resultBox).toBeInTheDocument();
  });

  it('typing 12.5 at 4 decimal places shows exactly 27.5578', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /4 decimal places/i }));
    const input = screen.getByRole('spinbutton', { name: /weight in kilograms/i });
    await user.type(input, '12.5');
    expect(screen.getByText('27.5578')).toBeInTheDocument();
  });

  it('typing 12.5 at 6 decimal places shows exactly 27.557783', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /6 decimal places/i }));
    const input = screen.getByRole('spinbutton', { name: /weight in kilograms/i });
    await user.type(input, '12.5');
    expect(screen.getByText('27.557783')).toBeInTheDocument();
  });

  it('entering 0 shows a dash (zero is not a valid weight)', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByRole('spinbutton', { name: /weight in kilograms/i });
    await user.type(input, '0');
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('entering a negative number shows a dash', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByRole('spinbutton', { name: /weight in kilograms/i });
    await user.type(input, '-5');
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('changing precision while a value is entered immediately refreshes the result', async () => {
    const user = userEvent.setup();
    render(<App />);
    // Start at 4dp
    await user.click(screen.getByRole('button', { name: /4 decimal places/i }));
    const input = screen.getByRole('spinbutton', { name: /weight in kilograms/i });
    await user.type(input, '12.5');
    expect(screen.getByText('27.5578')).toBeInTheDocument();
    // Switch to 6dp — result updates without re-typing
    await user.click(screen.getByRole('button', { name: /6 decimal places/i }));
    expect(screen.getByText('27.557783')).toBeInTheDocument();
  });
});
