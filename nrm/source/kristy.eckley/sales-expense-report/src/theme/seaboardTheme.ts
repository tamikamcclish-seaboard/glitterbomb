import { createTheme, alpha } from '@mui/material/styles';

const PRIMARY = '#02519B';
const ACCENT = '#F0682E';
const HEADING = '#000000';
const BODY = '#35353A';
const STROKE = '#E3E3E3';
const HEADER_BG = '#F7FAFF';
const PAGE_BG = '#F6F6F6';
const CARD_BG = '#F3F9FF';

const seaboardTheme = createTheme({
  palette: {
    primary: {
      main: PRIMARY,
      dark: '#013d74',
      light: '#3474af',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: ACCENT,
      dark: '#c05322',
      light: '#f38658',
      contrastText: '#FFFFFF',
    },
    background: {
      default: PAGE_BG,
      paper: '#FFFFFF',
    },
    text: {
      primary: BODY,
      secondary: alpha(BODY, 0.7),
    },
    divider: STROKE,
    info: { main: '#2196F3' },
    success: { main: '#4CAF50' },
    error: { main: '#F44336' },
    warning: { main: '#FF9800' },
  },
  typography: {
    fontFamily: '"Lato", "Helvetica Neue", Arial, sans-serif',
    h4: {
      fontSize: '22px',
      fontWeight: 900,
      letterSpacing: '-0.02em',
      color: HEADING,
    },
    h5: {
      fontSize: '18px',
      fontWeight: 700,
      color: HEADING,
    },
    h6: {
      fontSize: '16px',
      fontWeight: 700,
      color: HEADING,
    },
    subtitle1: {
      fontSize: '14px',
      fontWeight: 700,
      textTransform: 'uppercase' as const,
      letterSpacing: '0.06em',
      color: PRIMARY,
    },
    body1: {
      fontSize: '14px',
      fontWeight: 400,
      lineHeight: 1.7,
      color: BODY,
    },
    body2: {
      fontSize: '13px',
      fontWeight: 400,
      lineHeight: 1.6,
      color: BODY,
    },
    button: {
      fontSize: '14px',
      fontWeight: 700,
      textTransform: 'none' as const,
    },
  },
  shape: {
    borderRadius: 10,
  },
  shadows: [
    'none',
    '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
    '0 2px 6px rgba(0,0,0,0.06), 0 2px 4px rgba(0,0,0,0.04)',
    '0 4px 12px rgba(0,0,0,0.07), 0 2px 6px rgba(0,0,0,0.04)',
    '0 6px 16px rgba(0,0,0,0.08), 0 3px 8px rgba(0,0,0,0.04)',
    '0 8px 24px rgba(0,0,0,0.10), 0 4px 10px rgba(0,0,0,0.05)',
    '0 12px 28px rgba(0,0,0,0.10)',
    '0 14px 32px rgba(0,0,0,0.10)',
    '0 16px 36px rgba(0,0,0,0.10)',
    '0 18px 40px rgba(0,0,0,0.10)',
    '0 20px 44px rgba(0,0,0,0.10)',
    '0 22px 48px rgba(0,0,0,0.10)',
    '0 24px 52px rgba(0,0,0,0.10)',
    '0 26px 56px rgba(0,0,0,0.12)',
    '0 28px 60px rgba(0,0,0,0.12)',
    '0 30px 64px rgba(0,0,0,0.12)',
    '0 32px 68px rgba(0,0,0,0.14)',
    '0 34px 72px rgba(0,0,0,0.14)',
    '0 36px 76px rgba(0,0,0,0.14)',
    '0 38px 80px rgba(0,0,0,0.16)',
    '0 40px 84px rgba(0,0,0,0.16)',
    '0 42px 88px rgba(0,0,0,0.16)',
    '0 44px 92px rgba(0,0,0,0.18)',
    '0 46px 96px rgba(0,0,0,0.18)',
    '0 48px 100px rgba(0,0,0,0.20)',
  ],
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '8px 24px',
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            transform: 'translateY(-1px)',
          },
        },
        containedPrimary: {
          background: `linear-gradient(135deg, ${PRIMARY}, #3474af)`,
          boxShadow: '0 2px 8px rgba(2,81,155,0.3)',
          '&:hover': {
            background: `linear-gradient(135deg, ${ACCENT}, #f38658)`,
            boxShadow: '0 4px 14px rgba(240,104,46,0.35)',
          },
        },
        outlinedPrimary: {
          borderColor: PRIMARY,
          '&:hover': {
            backgroundColor: alpha(PRIMARY, 0.06),
            borderColor: PRIMARY,
          },
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: 'small',
        variant: 'outlined',
      },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
            backgroundColor: '#FFFFFF',
            transition: 'box-shadow 0.2s ease',
            '&:hover': {
              boxShadow: `0 0 0 2px ${alpha(PRIMARY, 0.1)}`,
            },
            '&.Mui-focused': {
              boxShadow: `0 0 0 3px ${alpha(PRIMARY, 0.18)}`,
            },
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          border: `1px solid ${STROKE}`,
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.10)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 14,
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: `linear-gradient(135deg, #013d74, ${PRIMARY})`,
          backdropFilter: 'blur(12px)',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 700,
          fontSize: '12px',
          textTransform: 'uppercase' as const,
          letterSpacing: '0.05em',
          color: PRIMARY,
          backgroundColor: HEADER_BG,
          borderBottom: `2px solid ${PRIMARY}`,
        },
        body: {
          fontSize: '13px',
          borderBottom: `1px solid ${STROKE}`,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 8,
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: 8,
          fontSize: '12px',
          backgroundColor: alpha(HEADING, 0.9),
          backdropFilter: 'blur(8px)',
        },
      },
    },
  },
});

export { PRIMARY, ACCENT, HEADING, BODY, STROKE, HEADER_BG, PAGE_BG, CARD_BG };
export default seaboardTheme;
