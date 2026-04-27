import { createTheme } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface TypeBackground {
    card: string;
    header: string;
  }
}

export const seaboardTheme = createTheme({
  palette: {
    primary: {
      main: '#02519B',
      dark: '#024080',
      light: '#3377B5',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#F0682E',
      light: '#F5935E',
      dark: '#C04E1E',
      contrastText: '#FFFFFF',
    },
    background: {
      default: '#F6F6F6',
      paper: '#F3F9FF',
      card: '#F3F9FF',
      header: '#F7FAFF',
    },
    text: {
      primary: '#35353A',
      secondary: '#000000',
    },
    error: { main: '#F44336' },
    warning: { main: '#FF9800' },
    success: { main: '#4CAF50' },
    info: { main: '#2196F3' },
    divider: '#E3E3E3',
  },
  typography: {
    fontFamily: '"Lato", sans-serif',
    h1: {
      fontSize: '22px',
      fontWeight: 900,
      letterSpacing: '-0.02em',
      color: '#000000',
    },
    h2: {
      fontSize: '18px',
      fontWeight: 700,
      color: '#000000',
    },
    h3: {
      fontSize: '14px',
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      color: '#000000',
    },
    h4: {
      fontSize: '14px',
      fontWeight: 700,
      color: '#000000',
    },
    body1: {
      fontSize: '14px',
      fontWeight: 400,
      lineHeight: 1.7,
      color: '#35353A',
    },
    body2: {
      fontSize: '12px',
      fontWeight: 400,
      lineHeight: 1.6,
      color: '#35353A',
    },
    button: {
      fontSize: '14px',
      fontWeight: 700,
      textTransform: 'none',
    },
    subtitle1: {
      fontSize: '14px',
      fontWeight: 600,
      color: '#35353A',
    },
    subtitle2: {
      fontSize: '12px',
      fontWeight: 600,
      color: '#35353A',
    },
    caption: {
      fontSize: '12px',
      fontWeight: 400,
      color: '#35353A',
    },
  },
  shape: {
    borderRadius: 8,
  },
  shadows: [
    'none',
    '0px 1px 3px rgba(0,0,0,0.04), 0px 1px 2px rgba(0,0,0,0.06)',
    '0px 2px 4px rgba(0,0,0,0.04), 0px 1px 3px rgba(0,0,0,0.08)',
    '0px 4px 6px rgba(0,0,0,0.04), 0px 2px 4px rgba(0,0,0,0.06)',
    '0px 6px 10px rgba(0,0,0,0.06), 0px 3px 6px rgba(0,0,0,0.04)',
    '0px 8px 16px rgba(0,0,0,0.08), 0px 4px 8px rgba(0,0,0,0.04)',
    '0px 12px 24px rgba(0,0,0,0.10), 0px 6px 12px rgba(0,0,0,0.04)',
    '0px 16px 32px rgba(0,0,0,0.10), 0px 8px 16px rgba(0,0,0,0.06)',
    '0px 20px 40px rgba(0,0,0,0.12), 0px 10px 20px rgba(0,0,0,0.06)',
    '0px 24px 48px rgba(0,0,0,0.12), 0px 12px 24px rgba(0,0,0,0.06)',
    '0px 28px 56px rgba(0,0,0,0.14), 0px 14px 28px rgba(0,0,0,0.06)',
    '0px 32px 64px rgba(0,0,0,0.14), 0px 16px 32px rgba(0,0,0,0.08)',
    '0px 36px 72px rgba(0,0,0,0.16), 0px 18px 36px rgba(0,0,0,0.08)',
    '0px 40px 80px rgba(0,0,0,0.16), 0px 20px 40px rgba(0,0,0,0.08)',
    '0px 44px 88px rgba(0,0,0,0.18), 0px 22px 44px rgba(0,0,0,0.08)',
    '0px 48px 96px rgba(0,0,0,0.18), 0px 24px 48px rgba(0,0,0,0.10)',
    '0px 52px 104px rgba(0,0,0,0.20), 0px 26px 52px rgba(0,0,0,0.10)',
    '0px 56px 112px rgba(0,0,0,0.20), 0px 28px 56px rgba(0,0,0,0.10)',
    '0px 60px 120px rgba(0,0,0,0.22), 0px 30px 60px rgba(0,0,0,0.12)',
    '0px 64px 128px rgba(0,0,0,0.22), 0px 32px 64px rgba(0,0,0,0.12)',
    '0px 68px 136px rgba(0,0,0,0.24), 0px 34px 68px rgba(0,0,0,0.12)',
    '0px 72px 144px rgba(0,0,0,0.24), 0px 36px 72px rgba(0,0,0,0.14)',
    '0px 76px 152px rgba(0,0,0,0.26), 0px 38px 76px rgba(0,0,0,0.14)',
    '0px 80px 160px rgba(0,0,0,0.26), 0px 40px 80px rgba(0,0,0,0.14)',
    '0px 84px 168px rgba(0,0,0,0.28), 0px 42px 84px rgba(0,0,0,0.16)',
  ],
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 700,
          fontSize: '14px',
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        },
        containedPrimary: {
          '&:hover': {
            backgroundColor: '#F0682E',
          },
        },
        outlinedPrimary: {
          borderColor: '#02519B',
          color: '#02519B',
          '&:hover': {
            borderColor: '#F0682E',
            color: '#F0682E',
            backgroundColor: 'rgba(240, 104, 46, 0.04)',
          },
        },
      },
      defaultProps: {
        disableElevation: true,
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            transform: 'translateY(-2px)',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 16,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 12,
        },
        root: {
          '& .MuiBackdrop-root': {
            backdropFilter: 'blur(4px)',
          },
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: 'small',
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          '& .MuiTableCell-head': {
            fontWeight: 700,
            fontSize: '12px',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: '#35353A',
          },
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: '#F6F6F6',
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(2, 81, 155, 0.3) transparent',
          '&::-webkit-scrollbar': {
            width: '6px',
          },
          '&::-webkit-scrollbar-track': {
            background: 'transparent',
          },
          '&::-webkit-scrollbar-thumb': {
            borderRadius: '3px',
            backgroundColor: 'rgba(2, 81, 155, 0.3)',
            '&:hover': {
              backgroundColor: 'rgba(2, 81, 155, 0.5)',
            },
          },
        },
        /* Global focus-visible styles for all interactive elements */
        '*, *::before, *::after': {
          '&:focus-visible': {
            outline: '2px solid #F0682E',
            outlineOffset: '2px',
          },
        },
      },
    },
  },
});
