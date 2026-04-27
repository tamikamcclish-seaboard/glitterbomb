import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material';
import FilterDropdown from '../components/FilterDropdown';

const theme = createTheme();

describe('FilterDropdown', () => {
  const options = ['Received', 'Closed'];

  it('renders the label', () => {
    render(
      <ThemeProvider theme={theme}>
        <FilterDropdown label="Status" value="" options={options} onChange={vi.fn()} />
      </ThemeProvider>
    );
    expect(screen.getAllByText('Status').length).toBeGreaterThanOrEqual(1);
  });

  it('triggers onChange when a value is selected', () => {
    const onChange = vi.fn();
    render(
      <ThemeProvider theme={theme}>
        <FilterDropdown label="Status" value="" options={options} onChange={onChange} />
      </ThemeProvider>
    );
    // Open the select
    fireEvent.mouseDown(screen.getByRole('combobox'));
    // Click an option
    fireEvent.click(screen.getByText('Received'));
    expect(onChange).toHaveBeenCalledWith('Received');
  });

  it('shows "All" option', () => {
    render(
      <ThemeProvider theme={theme}>
        <FilterDropdown label="Status" value="" options={options} onChange={vi.fn()} />
      </ThemeProvider>
    );
    fireEvent.mouseDown(screen.getByRole('combobox'));
    expect(screen.getByText('All')).toBeInTheDocument();
  });
});
