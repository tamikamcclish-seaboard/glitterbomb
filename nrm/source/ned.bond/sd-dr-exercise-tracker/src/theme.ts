import { createTheme } from '@mui/material/styles';

export const appTheme = createTheme({
  palette: {
    primary: {
      main: '#02519B',
    },
    secondary: {
      main: '#F0682E',
    },
    background: {
      default: '#F6F6F6',
      paper: '#F3F9FF',
    },
    text: {
      primary: '#000000',
      secondary: '#35353A',
    },
    success: {
      main: '#4CAF50',
    },
    warning: {
      main: '#FF9800',
    },
    error: {
      main: '#F44336',
    },
    info: {
      main: '#2196F3',
    },
  },
  shape: {
    borderRadius: 18,
  },
  typography: {
    fontFamily: 'Lato, sans-serif',
    h1: {
      fontSize: '2.1rem',
      fontWeight: 900,
      lineHeight: 1.05,
    },
    h2: {
      fontSize: '1.3rem',
      fontWeight: 800,
    },
    h3: {
      fontSize: '1rem',
      fontWeight: 700,
    },
    button: {
      fontWeight: 700,
      textTransform: 'none',
    },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid rgba(2, 81, 155, 0.08)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          paddingInline: 18,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
        },
      },
    },
  },
});