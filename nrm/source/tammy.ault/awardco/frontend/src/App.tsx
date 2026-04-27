import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './theme';
import { AuthProvider } from './auth/AuthContext';
import AppShell from './components/layout/AppShell';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import RecognitionEventsPage from './pages/RecognitionEventsPage';
import RewardManagementPage from './pages/RewardManagementPage';
import CardQueuePage from './pages/CardQueuePage';
import PayrollExportsPage from './pages/PayrollExportsPage';
import BudgetDashboardPage from './pages/BudgetDashboardPage';
import ReportsPage from './pages/ReportsPage';
import ConfigurationPage from './pages/ConfigurationPage';
import ManagerCalendarPage from './pages/ManagerCalendarPage';
import RewardClaimPage from './pages/RewardClaimPage';

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/claim/:token" element={<RewardClaimPage />} />
            <Route element={<AppShell />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/events" element={<RecognitionEventsPage />} />
              <Route path="/rewards" element={<RewardManagementPage />} />
              <Route path="/cards" element={<CardQueuePage />} />
              <Route path="/payroll" element={<PayrollExportsPage />} />
              <Route path="/budgets" element={<BudgetDashboardPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/config" element={<ConfigurationPage />} />
              <Route path="/manager" element={<ManagerCalendarPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
