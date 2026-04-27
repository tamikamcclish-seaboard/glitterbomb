import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Fade from '@mui/material/Fade'
import { useToast } from './ToastContext'

/**
 * Renders all active toasts in a fixed top-right container.
 * Mount once inside <ToastProvider>, just inside the ThemeProvider.
 */
export function ToastContainer() {
  const { toasts, dismissToast } = useToast()

  return (
    <Box
      sx={{
        position: 'fixed',
        top: 80,
        right: 24,
        zIndex: 2000,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        maxWidth: 380,
        pointerEvents: 'none',
      }}
    >
      {toasts.map((toast) => (
        <Fade key={toast.id} in mountOnEnter unmountOnExit>
          <Alert
            severity={toast.severity}
            onClick={() => dismissToast(toast.id)}
            sx={{
              cursor: 'pointer',
              pointerEvents: 'auto',
              boxShadow: 3,
              borderRadius: 2,
            }}
          >
            {toast.message}
          </Alert>
        </Fade>
      ))}
    </Box>
  )
}
