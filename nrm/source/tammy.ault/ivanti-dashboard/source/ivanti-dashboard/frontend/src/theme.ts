import { createTheme } from '@mui/material/styles';

// Extend the MUI palette with custom properties
declare module '@mui/material/styles' {
  interface Palette {
    cardBg: string;
    heading: string;
    headerGradientStart: string;
    headerGradientEnd: string;
  }
  interface PaletteOptions {
    cardBg?: string;
    heading?: string;
    headerGradientStart?: string;
    headerGradientEnd?: string;
  }
}

const theme = createTheme({
  palette: {
    primary: { main: '#02519B' },
    secondary: { main: '#F0682E' },
    error: { main: '#F44336' },
    warning: { main: '#FF9800' },
    success: { main: '#4CAF50' },
    text: { primary: '#35353A' },
    background: { default: '#F6F6F6' },
    divider: '#E3E3E3',
    cardBg: '#F3F9FF',
    heading: '#000000',
    headerGradientStart: '#01407A',
    headerGradientEnd: '#02519B',
  },
  typography: {
    fontFamily: "'Lato', sans-serif",
  },
});

export default theme;
