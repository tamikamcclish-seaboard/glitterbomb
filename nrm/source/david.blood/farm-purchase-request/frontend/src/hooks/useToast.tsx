import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { Snackbar, Alert, type AlertColor } from '@mui/material';

interface ToastMessage {
  id: number;
  title: string;
  message?: string;
  severity: AlertColor;
}

interface ToastContextValue {
  showToast: (title: string, message?: string, severity?: AlertColor) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

let nextId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((title: string, message?: string, severity: AlertColor = 'success') => {
    const id = ++nextId;
    setToasts(prev => [...prev, { id, title, message, severity }]);
  }, []);

  const handleClose = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const current = toasts[0];

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {current && (
        <Snackbar
          open
          autoHideDuration={3500}
          onClose={() => handleClose(current.id)}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          sx={{ mt: 7 }}
        >
          <Alert
            onClose={() => handleClose(current.id)}
            severity={current.severity}
            variant="filled"
            sx={{ width: '100%' }}
          >
            <strong>{current.title}</strong>
            {current.message && <div>{current.message}</div>}
          </Alert>
        </Snackbar>
      )}
    </ToastContext.Provider>
  );
}
