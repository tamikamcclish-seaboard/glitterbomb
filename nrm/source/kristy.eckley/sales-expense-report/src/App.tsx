import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  CssBaseline,
  alpha,
} from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import seaboardTheme, { PRIMARY } from './theme/seaboardTheme';
import ExpenseReportForm from './components/ExpenseReportForm';
import SeaboardLogo from './components/SeaboardLogo';

const App: React.FC = () => (
  <ThemeProvider theme={seaboardTheme}>
    <CssBaseline />

    {/* ---- App Bar ---- */}
    <AppBar position="sticky" elevation={4}>
      <Toolbar sx={{ gap: 2, py: 1 }}>
        {/* Logo container with frosted glass effect */}
        <Box
          sx={{
            px: 1.5,
            py: 0.75,
            borderRadius: '12px',
            background: alpha('#fff', 0.12),
            backdropFilter: 'blur(8px)',
            border: `1px solid ${alpha('#fff', 0.18)}`,
            display: 'flex',
            alignItems: 'center',
            transition: 'background 0.2s ease',
            '&:hover': { background: alpha('#fff', 0.18) },
          }}
        >
          <SeaboardLogo height={38} white />
        </Box>

        <Box sx={{ flexGrow: 1 }} />

        <Typography
          sx={{
            color: alpha('#fff', 0.85),
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          Sales Expense Report
        </Typography>
      </Toolbar>
    </AppBar>

    {/* ---- Page Content ---- */}
    <Box
      sx={{
        minHeight: '100vh',
        backgroundColor: '#F6F6F6',
        pt: 2,
        pb: 6,
      }}
    >
      <ExpenseReportForm />
    </Box>

    {/* ---- Footer ---- */}
    <Box
      component="footer"
      sx={{
        py: 2,
        px: 3,
        textAlign: 'center',
        backgroundColor: PRIMARY,
        color: alpha('#fff', 0.7),
        fontSize: 12,
      }}
    >
      © {new Date().getFullYear()} Seaboard Foods. All rights reserved.
    </Box>
  </ThemeProvider>
);

export default App;
