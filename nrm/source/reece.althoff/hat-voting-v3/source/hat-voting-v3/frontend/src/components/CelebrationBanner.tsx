import { useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';

export function CelebrationBanner() {
  const { celebrationFired } = useAppContext();
  const hasShown = useRef(false);

  useEffect(() => {
    if (celebrationFired && !hasShown.current) {
      hasShown.current = true;
    }
  }, [celebrationFired]);

  if (!celebrationFired || !hasShown.current) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0,
        background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))',
        color: '#fff',
        textAlign: 'center',
        padding: '1rem',
        fontWeight: 700,
        fontSize: '1.2rem',
        zIndex: 999,
        animation: 'slideDown 0.4s ease-out',
      }}
    >
      🥓 Winners have been announced! 🥓
      <style>{`
        @keyframes slideDown {
          from { transform: translateY(-100%); opacity: 0; }
          to   { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
