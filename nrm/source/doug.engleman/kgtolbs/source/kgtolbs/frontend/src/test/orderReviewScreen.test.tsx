// T19 — OrderReviewScreen tests.
// Verifies: seeded completed orders are listed; draft orders are NOT shown; heading renders.

import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material';
import { ToastProvider } from '../components/Toast';
import { PrecisionProvider } from '../context/PrecisionContext';
import { OrdersProvider } from '../context/OrdersContext';
import OrderReviewScreen from '../screens/OrderReviewScreen';

const theme = createTheme();

function renderReview() {
  return render(
    <ThemeProvider theme={theme}>
      <PrecisionProvider>
        <OrdersProvider>
          <ToastProvider>
            <MemoryRouter initialEntries={['/review']}>
              <Routes>
                <Route path="/review"     element={<OrderReviewScreen />} />
                <Route path="/review/:id" element={<div>Detail View</div>} />
                <Route path="/order"      element={<div>Order Screen</div>} />
              </Routes>
            </MemoryRouter>
          </ToastProvider>
        </OrdersProvider>
      </PrecisionProvider>
    </ThemeProvider>,
  );
}

describe('OrderReviewScreen', () => {
  it('renders the screen heading', () => {
    renderReview();
    expect(screen.getByRole('heading', { name: /order review/i })).toBeInTheDocument();
  });

  it('lists all 6 seeded completed orders', () => {
    renderReview();
    expect(screen.getByText('ORD-0002')).toBeInTheDocument();
    expect(screen.getByText('ORD-0003')).toBeInTheDocument();
    expect(screen.getByText('ORD-0005')).toBeInTheDocument();
    expect(screen.getByText('ORD-0006')).toBeInTheDocument();
    expect(screen.getByText('ORD-0008')).toBeInTheDocument();
    expect(screen.getByText('ORD-0009')).toBeInTheDocument();
  });

  it('does NOT list the draft orders (ORD-0001, ORD-0004, ORD-0007)', () => {
    renderReview();
    expect(screen.queryByText('ORD-0001')).not.toBeInTheDocument();
    expect(screen.queryByText('ORD-0004')).not.toBeInTheDocument();
    expect(screen.queryByText('ORD-0007')).not.toBeInTheDocument();
  });

  it('shows all three customer names in completed order rows', () => {
    renderReview();
    expect(screen.getAllByText('Northern Protein Inc.').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Midwest Pork Collective').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Heartland Food Distributors').length).toBeGreaterThanOrEqual(1);
  });

  it('shows a New Order button', () => {
    renderReview();
    expect(screen.getByRole('button', { name: /new order/i })).toBeInTheDocument();
  });

  it('displays the table header columns', () => {
    renderReview();
    expect(screen.getByText('Order #')).toBeInTheDocument();
    expect(screen.getByText('Total KG')).toBeInTheDocument();
    expect(screen.getByText('Total LBS')).toBeInTheDocument();
    expect(screen.getByText('Est. Value (USD)')).toBeInTheDocument();
  });
});
