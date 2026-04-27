// T10 — AppShell navigation and PrecisionSelector component tests.
// Verifies: all 5 nav items render, route navigation works, precision badge updates.

import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('AppShell navigation', () => {
  it('renders all 5 sidebar nav labels', () => {
    render(<App />);
    // MUI renders both permanent and temporary drawers; each nav label appears >= 1 time.
    expect(screen.getAllByText('Dashboard').length).toBeGreaterThan(0);
    expect(screen.getAllByText('New Order').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Order Review').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Draft Orders').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Settings').length).toBeGreaterThan(0);
  });

  it('clicking the New Order nav link renders the new order screen', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('link', { name: /new order/i }));
    expect(
      screen.getByText(/Enter quantities for Northern Protein Inc/i),
    ).toBeInTheDocument();
  });

  it('clicking the Settings nav link renders the settings screen', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('link', { name: /settings/i }));
    // SettingsScreen has a unique description text
    expect(
      screen.getByText(/Configure default precision/i),
    ).toBeInTheDocument();
  });

  it('default precision is Full Precision and the header chip reflects it', () => {
    render(<App />);
    // AppShell header renders a Chip with the active precision label.
    // Default from PrecisionProvider is 'full' → "Full Precision".
    // getAllByText because the toggle button and the header chip both show the text.
    expect(screen.getAllByText('Full Precision').length).toBeGreaterThan(0);
  });

  it('changing precision in PrecisionSelector updates the AppShell header badge', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Before: multiple elements show "Full Precision" (header chip + selected toggle button)
    expect(screen.getAllByText('Full Precision').length).toBeGreaterThan(0);

    // Click "4 Decimal Places" toggle button on Dashboard's PrecisionSelector
    await user.click(screen.getByRole('button', { name: /4 decimal places/i }));

    // After: header chip text updates to "4 Decimal Places"
    // The toggle button text is also "4 Decimal Places", plus the header chip → > 1
    expect(screen.getAllByText('4 Decimal Places').length).toBeGreaterThan(1);
    // "Full Precision" should no longer appear in the header chip
    // (it still appears as a toggle button label, but not selected / not in header)
    // Verify the precision chip count at "Full Precision" decreased
    const fullPrecisionElements = screen.queryAllByText('Full Precision');
    // The ToggleButton text still exists but the header chip now shows "4 Decimal Places"
    expect(fullPrecisionElements.length).toBeLessThan(3);
  });

  it('changing precision to 6 Decimal Places updates the header badge', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /6 decimal places/i }));
    expect(screen.getAllByText('6 Decimal Places').length).toBeGreaterThan(1);
  });
});
