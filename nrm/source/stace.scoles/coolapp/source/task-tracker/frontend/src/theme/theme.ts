import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: { main: '#02519B', dark: '#013b72', light: '#e8f0fb' },
    secondary: { main: '#F0682E' },
    error: { main: '#F44336' },
    warning: { main: '#FF9800' },
    info: { main: '#2196F3' },
    success: { main: '#4CAF50' },
    background: { default: '#F6F6F6', paper: '#F3F9FF' },
    text: { primary: '#35353A', secondary: '#000000' },
  },
  typography: {
    fontFamily: "'Lato', sans-serif",
    h4: { fontWeight: 900, letterSpacing: '-0.02em' },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    subtitle1: { fontWeight: 600 },
    button: { fontWeight: 700, fontSize: '14px' },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiButton: {
      styleOverrides: {
        containedPrimary: {
          '&:hover': { backgroundColor: '#F0682E' },
        },
      },
    },
  },
});

export default theme;
