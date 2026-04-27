import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import Sidebar from './Sidebar';
import { renderWithProviders } from '../../test/renderWithRouter';

describe('Sidebar', () => {
  it('renders without crashing', () => {
    renderWithProviders(<Sidebar open={true} width={240} />);
    expect(screen.getByText('HELM')).toBeInTheDocument();
  });

  it('renders all expected navigation items when open', () => {
    renderWithProviders(<Sidebar open={true} width={240} />);
    const expectedLabels = [
      'Dashboard',
      'Investments',
      'My Approvals',
      'Budgets',
      'Forecasts',
      'Analytics',
      'Reports',
      'Scenarios',
      'Settings',
    ];
    for (const label of expectedLabels) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it('hides text labels when closed', () => {
    renderWithProviders(<Sidebar open={false} width={64} />);
    expect(screen.queryByText('Investments')).not.toBeInTheDocument();
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
  });
});
