import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { CircularProgress, Box } from '@mui/material';
import type { ReactNode } from 'react';
import theme from './theme/theme';
import { UserProvider } from './auth/UserProvider';
import { useAuth } from './hooks/useAuth';
import { getLoginUrl } from './auth/swaAuth';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';

function AuthGate({ children }: { children: ReactNode }) {
  const { loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!isAuthenticated) {
    // In production, SWA handles redirect via staticwebapp.config.json
    // For local dev, redirect to AAD login
    window.location.href = getLoginUrl();
    return null;
  }

  return <>{children}</>;
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <UserProvider>
        <AuthGate>
          <Layout>
            <Dashboard />
          </Layout>
        </AuthGate>
      </UserProvider>
    </ThemeProvider>
  );
}

export default App;

