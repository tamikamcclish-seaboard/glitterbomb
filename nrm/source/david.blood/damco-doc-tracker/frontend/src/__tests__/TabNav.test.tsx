import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TabNav from '../components/TabNav';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

function renderTabNav(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <TabNav />
    </MemoryRouter>
  );
}

describe('TabNav', () => {
  beforeEach(() => mockNavigate.mockClear());

  it('renders Dashboard and Reports tabs', () => {
    renderTabNav();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Reports')).toBeInTheDocument();
  });

  it('has role="tablist"', () => {
    renderTabNav();
    expect(screen.getByRole('tablist')).toBeInTheDocument();
  });

  it('Dashboard is active on root route', () => {
    renderTabNav('/');
    const dashboardTab = screen.getByRole('tab', { name: /Dashboard/i });
    expect(dashboardTab).toHaveAttribute('aria-selected', 'true');
  });

  it('Reports tab is active on /reports route', () => {
    renderTabNav('/reports');
    const reportsTab = screen.getByRole('tab', { name: /Reports/i });
    expect(reportsTab).toHaveAttribute('aria-selected', 'true');
  });

  it('navigates when tab is clicked', () => {
    renderTabNav('/');
    fireEvent.click(screen.getByRole('tab', { name: /Reports/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/reports');
  });
});
