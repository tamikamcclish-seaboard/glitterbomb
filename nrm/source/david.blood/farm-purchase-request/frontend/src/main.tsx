import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import { UserProvider } from './auth/UserProvider'
import { AuthorizationProvider } from './auth/AuthorizationContext'
import router from './router'

const theme = createTheme({
  palette: {
    primary: { main: '#2e7d32' },
    secondary: { main: '#ff9800' },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <UserProvider>
        <AuthorizationProvider>
          <RouterProvider router={router} />
        </AuthorizationProvider>
      </UserProvider>
    </ThemeProvider>
  </StrictMode>,
)
