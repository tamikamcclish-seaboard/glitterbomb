/**
 * Zustand state management for LegalLens
 */

import { create } from 'zustand';
import {
  AnalysisResult,
  ClauseAnalysis,
  ContractType,
  DealSide,
  RiskTolerance,
} from '../models/analysis';

export type AppView = 'summary' | 'clause-detail' | 'library' | 'settings' | 'compare';

interface AppState {
  // UI state
  view: AppView;
  setView: (view: AppView) => void;

  // Analysis state
  isAnalyzing: boolean;
  analysisProgress: string;
  analysisResult: AnalysisResult | null;
  analysisError: string | null;

  setAnalyzing: (analyzing: boolean, progress?: string) => void;
  setAnalysisResult: (result: AnalysisResult | null) => void;
  setAnalysisError: (error: string | null) => void;

  // Selected clause for detail view
  selectedClause: ClauseAnalysis | null;
  selectClause: (clause: ClauseAnalysis | null) => void;

  // Accepted (reviewed) clauses
  acceptedClauseIds: Set<string>;
  markClauseAccepted: (clauseId: string) => void;

  // Settings
  settings: UserSettings;
  updateSettings: (settings: Partial<UserSettings>) => void;

  // Auth
  userName: string | null;
  userRole: string | null;
  setUser: (name: string | null, role: string | null) => void;
}

export interface UserSettings {
  contractType: ContractType;
  dealSide: DealSide;
  riskTolerance: RiskTolerance;
  autoAnalyze: boolean;
  showNotifications: boolean;
  emailSummary: boolean;
}

const DEFAULT_SETTINGS: UserSettings = {
  contractType: ContractType.MSA,
  dealSide: DealSide.CustomerFacing,
  riskTolerance: RiskTolerance.Standard,
  autoAnalyze: true,
  showNotifications: true,
  emailSummary: false,
};

export const useAppStore = create<AppState>((set) => ({
  // UI state
  view: 'summary',
  setView: (view) => set({ view }),

  // Analysis state
  isAnalyzing: false,
  analysisProgress: '',
  analysisResult: null,
  analysisError: null,

  setAnalyzing: (isAnalyzing, progress = '') =>
    set({ isAnalyzing, analysisProgress: progress, analysisError: null }),
  setAnalysisResult: (analysisResult) =>
    set({ analysisResult, isAnalyzing: false, analysisProgress: '' }),
  setAnalysisError: (analysisError) =>
    set({ analysisError, isAnalyzing: false, analysisProgress: '' }),

  // Selected clause
  selectedClause: null,
  selectClause: (selectedClause) =>
    set({
      selectedClause,
      view: selectedClause ? 'clause-detail' : 'summary',
    }),

  // Accepted (reviewed) clauses
  acceptedClauseIds: new Set<string>(),
  markClauseAccepted: (clauseId) =>
    set((state) => {
      const next = new Set(state.acceptedClauseIds);
      next.add(clauseId);
      return { acceptedClauseIds: next };
    }),

  // Settings
  settings: DEFAULT_SETTINGS,
  updateSettings: (partial) =>
    set((state) => ({
      settings: { ...state.settings, ...partial },
    })),

  // Auth
  userName: null,
  userRole: null,
  setUser: (userName, userRole) => set({ userName, userRole }),
}));
