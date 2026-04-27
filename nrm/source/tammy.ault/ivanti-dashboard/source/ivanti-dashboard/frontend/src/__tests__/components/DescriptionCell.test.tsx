import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import theme from '../../theme';
import DescriptionCell from '../../components/DescriptionCell';

function renderCell(description: string, maxLength?: number) {
  return render(
    <ThemeProvider theme={theme}>
      <DescriptionCell description={description} maxLength={maxLength} />
    </ThemeProvider>,
  );
}

const longText = 'A'.repeat(250);
const shortText = 'Short description';

describe('DescriptionCell', () => {
  it('truncates at 200 chars with ellipsis for long text', () => {
    renderCell(longText);
    // Should show first 200 chars + ellipsis character
    expect(screen.getByText(`${'A'.repeat(200)}…`)).toBeInTheDocument();
  });

  it('"Show more" click expands to full text', () => {
    renderCell(longText);
    const toggle = screen.getByText('Show more');
    fireEvent.click(toggle);
    expect(screen.getByText(longText)).toBeInTheDocument();
    expect(screen.getByText('Show less')).toBeInTheDocument();
  });

  it('"Show less" click collapses back', () => {
    renderCell(longText);
    fireEvent.click(screen.getByText('Show more'));
    fireEvent.click(screen.getByText('Show less'));
    expect(screen.getByText(`${'A'.repeat(200)}…`)).toBeInTheDocument();
    expect(screen.getByText('Show more')).toBeInTheDocument();
  });

  it('renders short text without toggle link', () => {
    renderCell(shortText);
    expect(screen.getByText(shortText)).toBeInTheDocument();
    expect(screen.queryByText('Show more')).not.toBeInTheDocument();
    expect(screen.queryByText('Show less')).not.toBeInTheDocument();
  });
});
