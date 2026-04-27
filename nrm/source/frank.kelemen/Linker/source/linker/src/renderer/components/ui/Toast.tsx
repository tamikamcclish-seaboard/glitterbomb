import { useState, useEffect, useCallback, createContext, useContext, type ReactNode } from 'react';

interface ToastState {
  message: string;
  type: 'success' | 'error' | 'info';
  visible: boolean;
}

interface ToastContextValue {
  show: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const ToastContext = createContext<ToastContextValue>({ show: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState>({ message: '', type: 'success', visible: false });

  const show = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type, visible: true });
  }, []);

  useEffect(() => {
    if (!toast.visible) return;
    const timer = setTimeout(() => setToast((t) => ({ ...t, visible: false })), 4000);
    return () => clearTimeout(timer);
  }, [toast.visible]);

  const iconMap = { success: '✅', error: '❌', info: 'ℹ️' };
  const bgMap = { success: 'var(--success)', error: 'var(--error)', info: 'var(--info)' };

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast.visible && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            top: 16,
            right: 16,
            background: bgMap[toast.type],
            color: '#fff',
            padding: '12px 20px',
            borderRadius: 8,
            boxShadow: 'var(--shadow-lg)',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            zIndex: 9999,
            animation: 'toastIn 0.3s var(--spring)',
          }}
        >
          <style>{`@keyframes toastIn { from { opacity: 0; transform: translateY(-20px); } to { opacity: 1; transform: translateY(0); } }`}</style>
          <span>{iconMap[toast.type]}</span>
          {toast.message}
          <button
            onClick={() => setToast((t) => ({ ...t, visible: false }))}
            style={{
              background: 'none', border: 'none', color: '#fff', cursor: 'pointer',
              marginLeft: 8, fontSize: 16, lineHeight: 1, opacity: 0.7,
            }}
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}
    </ToastContext.Provider>
  );
}
