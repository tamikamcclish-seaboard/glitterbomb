import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import App from '../App';
import { appTheme } from '../theme';

function renderApp() {
  return render(
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  );
}

// Mock fetch globally
beforeEach(() => {
  global.fetch = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('App — ExerciseManager view', () => {
  it('renders the exercise manager with empty state when no exercises exist', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    });

    renderApp();

    await waitFor(() => {
      expect(screen.getByText('SD DR Exercise Tracker')).toBeTruthy();
    });

    expect(screen.getByText(/no exercises yet/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /new exercise/i })).toBeTruthy();
  });

  it('renders a list of exercises when the API returns data', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => [
        {
          id: 1,
          name: 'Q2 DR Exercise',
          coordinator: 'Ned Bond',
          startDate: '2026-05-01',
          endDate: '2026-05-03',
          readyByDate: '2026-04-28',
          createdAt: '2026-04-15T12:00:00.000Z',
          updatedAt: '2026-04-15T14:30:00.000Z',
        },
      ],
    });

    renderApp();

    await waitFor(() => {
      expect(screen.getByText('Q2 DR Exercise')).toBeTruthy();
    });

    expect(screen.getByText(/Ned Bond/)).toBeTruthy();
  });

  it('opens the create exercise dialog when clicking New Exercise', async () => {
    const user = userEvent.setup();

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    });

    renderApp();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /new exercise/i })).toBeTruthy();
    });

    await user.click(screen.getByRole('button', { name: /new exercise/i }));

    expect(screen.getByText('New Exercise', { selector: 'h2' })).toBeTruthy();
    expect(screen.getByLabelText(/exercise name/i)).toBeTruthy();
  });

  it('shows error state when API fails', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: async () => 'Internal Server Error',
      statusText: 'Internal Server Error',
    });

    renderApp();

    await waitFor(() => {
      expect(screen.getByText(/Internal Server Error/i)).toBeTruthy();
    });
  });
});