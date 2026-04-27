import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#02519B',
      dark: '#013d75',
    },
    secondary: {
      main: '#F0682E',
      dark: '#d55a25',
    },
    error: {
      main: '#F44336',
    },
    warning: {
      main: '#FF9800',
    },
    success: {
      main: '#4CAF50',
    },
    info: {
      main: '#2196F3',
    },
    background: {
      default: '#F6F6F6',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#35353A',
      secondary: '#9E9E9E',
    },
    divider: '#E3E3E3',
  },
  typography: {
    fontFamily: '"Lato", sans-serif',
    h1: { fontSize: '22px', fontWeight: 700, color: '#000000' },
    h2: { fontSize: '18px', fontWeight: 700, color: '#000000' },
    h3: { fontSize: '16px', fontWeight: 700, color: '#000000' },
    h5: { fontSize: '20px', fontWeight: 700, color: '#000000' },
    h6: { fontSize: '16px', fontWeight: 700, color: '#000000' },
    body1: { fontSize: '14px', fontWeight: 400 },
    body2: { fontSize: '13px', fontWeight: 400 },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 700,
          borderRadius: 4,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 2px 8px rgba(0,0,0,0.10)',
          borderRadius: 8,
        },
      },
    },
  },
});

export default theme;
