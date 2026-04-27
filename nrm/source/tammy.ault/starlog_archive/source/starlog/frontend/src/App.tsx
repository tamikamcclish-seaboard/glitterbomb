import { Routes, Route } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { AppShell } from './components/layout/AppShell';
import { Authorized } from './auth/Authorized';
import { DashboardPage } from './components/dashboard';
import { TimeEntryPage } from './components/time-entry';
import { ManagerDashboardPage } from './components/manager';
import { ReportsPage } from './components/reports';
import { AdminPanelPage, EmailPreviewPage } from './components/admin';
import { LoginPage } from './components/login';

function Placeholder({ label }: { label: string }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        minHeight: '60vh',
      }}
    >
      <Typography variant="h2" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Protected routes wrapped in AppShell layout */}
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/time-entry" element={<TimeEntryPage />} />
        <Route
          path="/team"
          element={
            <Authorized minimumRole="Manager" fallback={<Placeholder label="Access Denied" />}>
              <ManagerDashboardPage />
            </Authorized>
          }
        />
        <Route path="/reports" element={<ReportsPage />} />
        <Route
          path="/admin"
          element={
            <Authorized minimumRole="Admin" fallback={<Placeholder label="Access Denied" />}>
              <AdminPanelPage />
            </Authorized>
          }
        />
        <Route
          path="/admin/email-preview"
          element={
            <Authorized minimumRole="Admin" fallback={<Placeholder label="Access Denied" />}>
              <EmailPreviewPage />
            </Authorized>
          }
        />
      </Route>
    </Routes>
  );
}
