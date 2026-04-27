import { createTheme } from '@mui/material/styles';

const seaboardTheme = createTheme({
  palette: {
    primary: { main: '#02519B' },
    secondary: { main: '#F0682E' },
    background: { default: '#F6F6F6', paper: '#F3F9FF' },
    text: { primary: '#35353A' },
  },
  typography: {
    fontFamily: 'Lato, sans-serif',
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: 44,
          fontWeight: 700,
          fontSize: 14,
        },
      },
    },
  },
});

export default seaboardTheme;
