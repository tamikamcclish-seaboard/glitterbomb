import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Container,
  Button,
} from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import SettingsIcon from '@mui/icons-material/Settings';
import HistoryIcon from '@mui/icons-material/History';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import LogoutIcon from '@mui/icons-material/Logout';
import { OnboardingPage } from './features/onboarding';
import { AdminPage } from './features/admin';
import { HistoryPage } from './features/history';
import { ApprovalsPage } from './features/approvals';
import { useCurrentUser } from './auth/UserProvider';
import { logout } from './auth/swaAuth';

const WEB_VERSION = document.querySelector('meta[name="app-version"]')?.getAttribute('content') ?? 'unknown';

export default function App() {
  const location = useLocation();
  const user = useCurrentUser();
  const [apiVersion, setApiVersion] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/health')
      .then((r) => r.json())
      .then((data) => setApiVersion(data.version))
      .catch(() => setApiVersion(null));
  }, []);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="static">
        <Toolbar>
          <AssignmentIcon sx={{ mr: 1 }} />
          <Typography
            variant="h6"
            component={Link}
            to="/"
            sx={{
              flexGrow: 1,
              textDecoration: 'none',
              color: 'inherit',
            }}
          >
            Polaris Onboarding
            <Typography
              component="span"
              variant="caption"
              sx={{ ml: 1, opacity: 0.6, fontWeight: 400 }}
            >
              web v{WEB_VERSION}{apiVersion ? ` · api v${apiVersion}` : ''}
            </Typography>
          </Typography>
          <Button
            color="inherit"
            component={Link}
            to="/"
            variant={location.pathname === '/' ? 'outlined' : 'text'}
            sx={{ mr: 1 }}
          >
            Request Access
          </Button>
          <Button
            color="inherit"
            component={Link}
            to="/history"
            startIcon={<HistoryIcon />}
            variant={location.pathname === '/history' ? 'outlined' : 'text'}
            sx={{ mr: 1 }}
          >
            History
          </Button>
          <Button
            color="inherit"
            component={Link}
            to="/approvals"
            startIcon={<PendingActionsIcon />}
            variant={location.pathname === '/approvals' ? 'outlined' : 'text'}
            sx={{ mr: 1 }}
          >
            Approvals
          </Button>
          {user.isAdmin && (
            <Button
              color="inherit"
              component={Link}
              to="/admin"
              startIcon={<SettingsIcon />}
              variant={location.pathname === '/admin' ? 'outlined' : 'text'}
              sx={{ mr: 2 }}
            >
              Admin
            </Button>
          )}
          <>
            <Typography variant="body2" sx={{ mr: 1 }}>
              {user.displayName}
            </Typography>
            <Button
              color="inherit"
              size="small"
              startIcon={<LogoutIcon />}
              onClick={logout}
            >
              Sign Out
            </Button>
          </>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg">
        <Routes>
          <Route path="/" element={<OnboardingPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/approvals" element={<ApprovalsPage />} />
          <Route path="/admin" element={user.isAdmin ? <AdminPage /> : <Navigate to="/" replace />} />
        </Routes>
      </Container>
    </Box>
  );
}
