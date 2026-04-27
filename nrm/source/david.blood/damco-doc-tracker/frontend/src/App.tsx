import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import theme from './theme';
import { UserProvider } from './auth/UserProvider';
import { AuthorizationProvider } from './auth/AuthorizationContext';
import AppHeader from './components/AppHeader';
import TabNav from './components/TabNav';
import DashboardPage from './pages/DashboardPage';
import DocumentDetailPage from './pages/DocumentDetailPage';
import ReportsPage from './pages/ReportsPage';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <UserProvider>
        <AuthorizationProvider>
          <BrowserRouter>
            <AppHeader />
            <TabNav />
            <Box component="main" id="main-content">
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/documents/:id" element={<DocumentDetailPage />} />
                <Route path="/reports" element={<ReportsPage />} />
              </Routes>
            </Box>
          </BrowserRouter>
        </AuthorizationProvider>
      </UserProvider>
    </ThemeProvider>
  );
}

export default App;
