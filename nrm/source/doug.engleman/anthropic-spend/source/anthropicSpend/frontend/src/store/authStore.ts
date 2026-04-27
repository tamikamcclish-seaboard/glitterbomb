import { create } from 'zustand';
import { validateKey, loadFromKeyring, clearFromKeyring } from '../services/authService';

interface AuthState {
  isValid: boolean;
  masked: string | null;
  isDemo: boolean;
  isLoading: boolean;
  error: string | null;
  source: 'manual' | 'keyring' | null;
  validate: (rawKey: string, rememberOnDevice: boolean) => Promise<void>;
  loadFromKeyring: () => Promise<void>;
  enterDemoMode: () => void;
  disconnect: () => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isValid: false, masked: null, isDemo: false, isLoading: false, error: null, source: null,

  validate: async (rawKey, rememberOnDevice) => {
    set({ isLoading: true, error: null });
    try {
      const result = await validateKey(rawKey, rememberOnDevice);
      if (result.valid) {
        set({ isValid: true, masked: result.masked, source: 'manual', isLoading: false });
      } else {
        set({ isValid: false, error: 'Invalid API key — please check and try again', isLoading: false });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Validation failed';
      set({ isLoading: false, error: message });
    }
  },

  loadFromKeyring: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await loadFromKeyring();
      if (result.valid) {
        set({ isValid: true, masked: result.masked, source: 'keyring', isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false }); // Silently fail — user lands on setup screen
    }
  },

  enterDemoMode: () => set({ isDemo: true, isValid: true, masked: '••••demo', source: 'manual' }),

  disconnect: () => {
    clearFromKeyring().catch(() => {}); // fire-and-forget
    set({ isValid: false, isDemo: false, masked: null, source: null, error: null });
  },

  clearError: () => set({ error: null }),
}));
