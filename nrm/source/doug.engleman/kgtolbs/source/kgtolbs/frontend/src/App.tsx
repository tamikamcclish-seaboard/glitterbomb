// src/App.tsx
// Root application — providers + routing.

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { createTheme, ThemeProvider, CssBaseline } from '@mui/material';
import { PrecisionProvider } from './context/PrecisionContext';
import { OrdersProvider } from './context/OrdersContext';
import { ToastProvider } from './components/Toast';
import AppShell from './components/AppShell';
import DashboardScreen    from './screens/DashboardScreen';
import NewOrderScreen     from './screens/NewOrderScreen';
import OrderReviewScreen  from './screens/OrderReviewScreen';
import DraftOrdersScreen  from './screens/DraftOrdersScreen';
import OrderDetailScreen  from './screens/OrderDetailScreen';
import ExportScreen       from './screens/ExportScreen';
import EdiOutputScreen    from './screens/EdiOutputScreen';
import SettingsScreen     from './screens/SettingsScreen';

const theme = createTheme({
  palette: {
    primary: { main: '#02519B', dark: '#013d75', light: '#e8f0fb' },
    warning: { main: '#F0682E' },
    background: { default: '#f8f9fa' },
  },
  typography: {
    fontFamily: '"Lato", "Helvetica Neue", Arial, sans-serif',
    fontWeightBold: 700,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 700, borderRadius: 8 },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600 },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: { borderRadius: 12 },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          '&.Mui-selected': {
            backgroundColor: '#02519B',
            color: 'white',
            '&:hover': { backgroundColor: '#013d75' },
          },
        },
      },
    },
  },
});

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <PrecisionProvider>
        <OrdersProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<AppShell />}>
                  <Route path="/"            element={<DashboardScreen />} />
                  <Route path="/order"       element={<NewOrderScreen />} />
                  <Route path="/review"      element={<OrderReviewScreen />} />
                  <Route path="/review/:id"  element={<OrderDetailScreen />} />
                  <Route path="/drafts"      element={<DraftOrdersScreen />} />
                  <Route path="/drafts/:id"  element={<OrderDetailScreen />} />
                  <Route path="/export"      element={<ExportScreen />} />
                  <Route path="/edi"         element={<EdiOutputScreen />} />
                  <Route path="/settings"    element={<SettingsScreen />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </OrdersProvider>
      </PrecisionProvider>
    </ThemeProvider>
  );
}
