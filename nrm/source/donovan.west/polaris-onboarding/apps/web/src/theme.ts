import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#02519B',
    },
    secondary: {
      main: '#F0682E',
    },
    background: {
      default: '#F6F6F6',
    },
  },
  spacing: 8,
  typography: {
    fontFamily: '"Lato", "Helvetica", "Arial", sans-serif',
  },
});

export default theme;
