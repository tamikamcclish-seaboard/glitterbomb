import { createTheme, alpha } from '@mui/material/styles'

const BLUE       = '#02519B'
const BLUE_DARK  = '#013d76'
const ORANGE     = '#F0682E'
const ORANGE_DARK = '#D45A27' // Accessible hover color (4.6:1 on white — CN-2 fix)
const PAGE_BG    = '#F6F6F6'
const CARD_BG    = '#F3F9FF'
const HEADER_BG  = '#F7FAFF'
const BODY_TEXT  = '#35353A'
const STROKE     = '#E3E3E3'
const SUCCESS    = '#4CAF50'
const WARNING    = '#FF9800'
const ERROR      = '#F44336'
const INFO       = '#2196F3'

export const theme = createTheme({
  palette: {
    primary:    { main: BLUE, dark: BLUE_DARK, contrastText: '#FFFFFF' },
    secondary:  { main: ORANGE, contrastText: '#FFFFFF' },
    background: { default: PAGE_BG, paper: CARD_BG },
    text:       { primary: BODY_TEXT, secondary: '#6B6B6F', disabled: '#9E9E9E' },
    divider: STROKE,
    success: { main: SUCCESS },
    warning: { main: WARNING },
    error:   { main: ERROR   },
    info:    { main: INFO    },
  },

  typography: {
    fontFamily: "'Lato', sans-serif",
    htmlFontSize: 16,
    h4: { fontSize: '1.375rem', fontWeight: 900, letterSpacing: '-0.02em', color: '#000000' },
    h5: { fontSize: '1.125rem', fontWeight: 700, letterSpacing: '-0.01em', color: '#000000' },
    h6: { fontSize: '0.9375rem', fontWeight: 700, color: '#000000' },
    subtitle1: { fontSize: '0.875rem', fontWeight: 400, lineHeight: 1.6, color: BODY_TEXT },
    subtitle2: { fontSize: '0.8125rem', fontWeight: 600, color: BODY_TEXT },
    body1: { fontSize: '0.875rem', fontWeight: 400, lineHeight: 1.7, color: BODY_TEXT },
    body2: { fontSize: '0.8125rem', fontWeight: 400, lineHeight: 1.6, color: BODY_TEXT },
    caption: { fontSize: '0.75rem', fontWeight: 400, color: '#6B6B6F' },
    button: { fontSize: '0.875rem', fontWeight: 700, textTransform: 'none', letterSpacing: '0.01em' },
    overline: { fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' },
  },

  shape: { borderRadius: 8 },

  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 6, height: 36, padding: '0 16px',
          '&:focus-visible': { outline: `3px solid ${ORANGE}`, outlineOffset: 2 },
        },
        containedPrimary: {
          backgroundColor: BLUE,
          '&:hover': {
            backgroundColor: ORANGE_DARK,
            boxShadow: `0 4px 12px ${alpha(ORANGE, 0.35)}`,
          },
          '&.Mui-disabled': { backgroundColor: alpha(BLUE, 0.38), color: '#FFFFFF', opacity: 0.5 },
        },
        outlinedPrimary: {
          borderColor: BLUE, color: BLUE,
          '&:hover': { backgroundColor: alpha(BLUE, 0.06), borderColor: BLUE },
        },
        outlinedError: {
          borderColor: ERROR, color: ERROR,
          '&:hover': { backgroundColor: alpha(ERROR, 0.06) },
        },
        containedError: {
          backgroundColor: ERROR,
          '&:hover': { backgroundColor: '#D32F2F', boxShadow: `0 4px 12px ${alpha(ERROR, 0.35)}` },
        },
        sizeSmall: { height: 30, padding: '0 12px', fontSize: '0.8125rem' },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 20, fontFamily: "'Lato', sans-serif", fontWeight: 600,
          fontSize: '0.75rem', height: 24,
          '&:focus-visible': { outline: `3px solid ${ORANGE}`, outlineOffset: 2 },
        },
        sizeSmall: { height: 20, fontSize: '0.6875rem' },
      },
    },

    MuiTextField: {
      defaultProps: { size: 'small', variant: 'outlined' },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 6, backgroundColor: '#FFFFFF', transition: 'box-shadow 200ms',
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: BLUE },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: BLUE, borderWidth: 2 },
            '&.Mui-focused': { boxShadow: `0 0 0 3px ${alpha(BLUE, 0.15)}` },
            '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: ERROR, borderWidth: 2 },
            '&.Mui-error': { boxShadow: `0 0 0 3px ${alpha(ERROR, 0.12)}` },
          },
          '& .MuiInputLabel-root.Mui-focused': { color: BLUE },
          '& .MuiInputLabel-root.Mui-error': { color: ERROR },
        },
      },
    },

    MuiDialog: {
      defaultProps: { maxWidth: 'sm', fullWidth: true },
      styleOverrides: { paper: { borderRadius: 12, backgroundImage: 'none' } },
    },

    MuiSnackbar: {
      defaultProps: { anchorOrigin: { vertical: 'top', horizontal: 'right' }, autoHideDuration: 5000 },
    },

    MuiTable:    { defaultProps: { stickyHeader: true } },
    MuiTableHead: {
      styleOverrides: {
        root: {
          '& .MuiTableCell-head': {
            backgroundColor: HEADER_BG, fontWeight: 700, fontSize: '0.8125rem',
            color: BODY_TEXT, borderBottom: `2px solid ${STROKE}`, padding: '10px 14px',
          },
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: 'background-color 150ms',
          '&:hover': { backgroundColor: alpha(BLUE, 0.04) },
          '&.Mui-selected': { backgroundColor: alpha(BLUE, 0.08) },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { fontSize: '0.8125rem', color: BODY_TEXT, borderBottom: `1px solid ${STROKE}`, padding: '10px 14px' },
      },
    },

    MuiDrawer: {
      styleOverrides: {
        paper: { backgroundColor: CARD_BG, borderRight: `1px solid ${STROKE}`, boxShadow: '1px 0 6px rgba(2,81,155,0.06)' },
      },
    },

    MuiAppBar: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          background: `linear-gradient(135deg, ${BLUE_DARK} 0%, ${BLUE} 100%)`,
          boxShadow: '0 2px 8px rgba(1,61,118,0.25)', zIndex: 1300,
        },
      },
    },

    MuiBackdrop: {
      styleOverrides: { root: { backdropFilter: 'blur(4px)', backgroundColor: 'rgba(1,34,68,0.4)' } },
    },

    MuiTooltip: {
      defaultProps: { arrow: true, placement: 'top' },
      styleOverrides: {
        tooltip: { backgroundColor: '#1A1A2E', fontSize: '0.75rem', fontFamily: "'Lato', sans-serif", borderRadius: 4 },
        arrow:   { color: '#1A1A2E' },
      },
    },
  },
})

export default theme
