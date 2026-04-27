import { ThemeProvider } from '@mui/material/styles';
import { render } from '@testing-library/react';
import theme from '../theme/theme';

export function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
}
