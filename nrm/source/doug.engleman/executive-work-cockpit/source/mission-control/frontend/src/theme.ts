import { createTheme } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    brand: {
      primary: string;
      accent: string;
      headerGradient: string;
    };
  }
  interface PaletteOptions {
    brand?: {
      primary?: string;
      accent?: string;
      headerGradient?: string;
    };
  }
}

export const theme = createTheme({
  palette: {
    primary: {
      main: '#02519B',
      dark: '#01397a',
      light: '#3378b3',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#F0682E',
      dark: '#c94e1e',
      light: '#f3875c',
      contrastText: '#ffffff',
    },
    error: {
      main: '#d32f2f',
    },
    warning: {
      main: '#F0682E',
    },
    info: {
      main: '#02519B',
    },
    success: {
      main: '#2e7d32',
    },
    brand: {
      primary: '#02519B',
      accent: '#F0682E',
      headerGradient: 'linear-gradient(135deg, #01397a, #02519B)',
    },
  },
  typography: {
    fontFamily: '"Lato", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 600 },
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 500 },
    button: {
      fontWeight: 600,
      textTransform: 'none',
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          fontSize: '0.75rem',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:hover': {
            backgroundColor: 'rgba(2, 81, 155, 0.04)',
            cursor: 'pointer',
          },
        },
      },
    },
  },
});

// Lato font import — add to index.html or main.tsx via @fontsource
export const SEABOARD = {
  colors: {
    primary: '#02519B',
    primaryDark: '#01397a',
    accent: '#F0682E',
    headerGradient: 'linear-gradient(135deg, #01397a, #02519B)',
    agingGreen: '#2e7d32',
    agingYellow: '#f9a825',
    agingOrange: '#F0682E',
    agingRed: '#d32f2f',
  },
} as const;
