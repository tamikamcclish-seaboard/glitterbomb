import { createContext, useContext, useReducer, type ReactNode } from 'react';
import type { AppState, ClientPrincipal, CurrentView } from '../types';

interface AppContextState {
  serverState: AppState | null;
  currentUser: ClientPrincipal | null;
  currentView: CurrentView;
  celebrationFired: boolean;
  isAdmin: boolean;
}

type Action =
  | { type: 'SET_STATE'; payload: AppState }
  | { type: 'SET_USER'; payload: ClientPrincipal | null }
  | { type: 'SET_VIEW'; payload: CurrentView }
  | { type: 'SET_CELEBRATION_FIRED' }
  | { type: 'SET_ADMIN'; payload: boolean };

const initialState: AppContextState = {
  serverState: null,
  currentUser: null,
  currentView: 'participant',
  celebrationFired: false,
  isAdmin: false,
};

function reducer(state: AppContextState, action: Action): AppContextState {
  switch (action.type) {
    case 'SET_STATE':
      return { ...state, serverState: action.payload };
    case 'SET_USER':
      return { ...state, currentUser: action.payload };
    case 'SET_VIEW':
      return { ...state, currentView: action.payload };
    case 'SET_CELEBRATION_FIRED':
      return { ...state, celebrationFired: true };
    case 'SET_ADMIN':
      return { ...state, isAdmin: action.payload };
    default:
      return state;
  }
}

type AppContextValue = AppContextState & { dispatch: React.Dispatch<Action> };
const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <AppContext.Provider value={{ ...state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}
