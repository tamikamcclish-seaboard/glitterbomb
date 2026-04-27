import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import '@fontsource/lato';
import seaboardTheme from './theme/seaboardTheme';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={seaboardTheme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </StrictMode>,
);
