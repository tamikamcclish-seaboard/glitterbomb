// T16 — NewOrderScreen tests.
// Verifies: real-time kg→lb for item 80146 (3.0 kg, unique description) qty 2 at all precisions,
// error when nothing selected, and Complete Order navigation.
// Item 80146: "Boneless Loin, Strap On, CC (frozen)" — unitWeightKg: 3.0
// qty=2 → extKg=6.0 → extLbs = 6.0 × 2.20462262185 = 13.22773573110

import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

/** Navigate to /order from the App root. */
async function gotoNewOrder(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('link', { name: /new order/i }));
}

describe('NewOrderScreen', () => {
  it('renders the customer banner and catalog table', async () => {
    const user = userEvent.setup();
    render(<App />);
    await gotoNewOrder(user);
    expect(screen.getByText('Northern Protein Inc.')).toBeInTheDocument();
    // "Boneless Pork Loin CC St-on VP" appears 3x (items 80137, 80143, 80144) — use getAllByText
    expect(screen.getAllByText('Boneless Pork Loin CC St-on VP').length).toBeGreaterThan(0);
    // "Bnls Loin Str-Off 8/up 1x5" is unique (item 80157)
    expect(screen.getByText('Bnls Loin Str-Off 8/up 1x5')).toBeInTheDocument();
  });

  it('entering qty 2 for item 80146 shows ext lbs at full precision ≈ 13.2277', async () => {
    const user = userEvent.setup();
    render(<App />);
    await gotoNewOrder(user);
    // Default precision is 'full'
    const qtyInput = screen.getByRole('spinbutton', {
      name: /quantity for boneless loin, strap on, cc \(frozen\)/i,
    });
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    // Ext LBS cell should show full-precision value for 3.0 kg × 2 = 6.0 kg
    const extLbsText = screen.getByText(/^13\.2/);
    expect(extLbsText).toBeInTheDocument();
  });

  it('ext lbs for item 80146 qty 2 at 4dp shows exactly 13.2277', async () => {
    const user = userEvent.setup();
    render(<App />);
    await gotoNewOrder(user);
    await user.click(screen.getByRole('button', { name: /4 decimal places/i }));
    const qtyInput = screen.getByRole('spinbutton', {
      name: /quantity for boneless loin, strap on, cc \(frozen\)/i,
    });
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    expect(screen.getByText('13.2277')).toBeInTheDocument();
  });

  it('ext lbs for item 80146 qty 2 at 6dp shows exactly 13.227736', async () => {
    const user = userEvent.setup();
    render(<App />);
    await gotoNewOrder(user);
    await user.click(screen.getByRole('button', { name: /6 decimal places/i }));
    const qtyInput = screen.getByRole('spinbutton', {
      name: /quantity for boneless loin, strap on, cc \(frozen\)/i,
    });
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    expect(screen.getByText('13.227736')).toBeInTheDocument();
  });

  it('changing precision while qty is entered refreshes all ext lbs cells', async () => {
    const user = userEvent.setup();
    render(<App />);
    await gotoNewOrder(user);
    await user.click(screen.getByRole('button', { name: /4 decimal places/i }));
    const qtyInput = screen.getByRole('spinbutton', {
      name: /quantity for boneless loin, strap on, cc \(frozen\)/i,
    });
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    expect(screen.getByText('13.2277')).toBeInTheDocument();
    // Switch to 6dp
    await user.click(screen.getByRole('button', { name: /6 decimal places/i }));
    expect(screen.getByText('13.227736')).toBeInTheDocument();
    expect(screen.queryByText('13.2277')).toBeNull();
  });

  it('clicking Complete Order with nothing selected shows an error alert', async () => {
    const user = userEvent.setup();
    render(<App />);
    await gotoNewOrder(user);
    await user.click(screen.getByRole('button', { name: /complete order/i }));
    expect(
      screen.getByText(/please select at least one item/i),
    ).toBeInTheDocument();
  });

  it('clicking Complete Order with a valid item navigates to order detail', async () => {
    const user = userEvent.setup();
    render(<App />);
    await gotoNewOrder(user);
    const qtyInput = screen.getByRole('spinbutton', {
      name: /quantity for boneless loin, strap on, cc \(frozen\)/i,
    });
    await user.clear(qtyInput);
    await user.type(qtyInput, '1');
    await user.click(screen.getByRole('button', { name: /complete order/i }));
    // Navigates to OrderDetailScreen — heading is the order ID (e.g. ORD-0007)
    expect(screen.getByRole('heading', { name: /ORD-\d+/i })).toBeInTheDocument();
    expect(screen.getByText('Northern Protein Inc.')).toBeInTheDocument();
  });
});
