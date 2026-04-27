// Extend express-session to include isAdmin
import 'express-session';

declare module 'express-session' {
  interface SessionData {
    isAdmin?: boolean;
  }
}

export interface AuthenticatedUser {
  userId: string;    // Entra object ID
  displayName: string;
}

// Augment express-serve-static-core so req.user is visible in all route handlers
declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}

export type VotingMode = 'cant_self_vote' | 'drawn_cant_vote' | 'free_vote';

export interface Participant {
  id: number;
  entra_id: string;
  name: string;
  email: string | null;          // email for pre-added participants; null for auto-registered
  in_hat: number;              // 0 or 1 (SQLite boolean)
  manual_previous_winner: number; // 0 or 1
}

export interface DrawnEntry {
  id: number;
  participant_name: string;
  draw_order: number;
}

export interface Category {
  id: number;
  name: string;
}

export interface Vote {
  id: number;
  category_id: number;
  voter_name: string;
  voted_for_name: string;
}

export interface HistoryEntry {
  id: number;
  week: number;
  drawn_names: string;  // JSON string
  results: string;      // JSON string
}

export interface Settings {
  current_week: number;
  voting_open: boolean;
  winners_announced: boolean;
  voting_mode: VotingMode;
  exclude_previous_winners: boolean;
}

export interface SuperUser {
  id: number;
  email: string;
}

export interface AppState {
  settings: Settings;
  participants: Participant[];
  drawn: DrawnEntry[];
  categories: Category[];
  votes: Vote[];
  history: HistoryEntry[];
}
