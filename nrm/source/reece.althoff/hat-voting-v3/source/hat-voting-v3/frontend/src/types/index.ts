export type VotingMode = 'cant_self_vote' | 'drawn_cant_vote' | 'free_vote';

export interface Participant {
  id: number;
  entra_id: string;
  name: string;
  in_hat: number;             // 0 | 1
  manual_previous_winner: number; // 0 | 1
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
  drawn_names: string;   // JSON string
  results: string;       // JSON string
}

export interface Settings {
  current_week: number;
  voting_open: boolean;
  winners_announced: boolean;
  voting_mode: VotingMode;
  exclude_previous_winners: boolean;
}

export interface AppState {
  settings: Settings;
  participants: Participant[];
  drawn: DrawnEntry[];
  categories: Category[];
  votes: Vote[];
  history: HistoryEntry[];
}

export interface ClientPrincipal {
  userId: string;
  userDetails: string;  // display name
  identityProvider: string;
}

export type CurrentView = 'participant' | 'admin-login' | 'admin';

export interface SuperUser {
  id: number | null;
  email: string;
  is_builtin: boolean;
}

// Tally shape received from tally:update socket event
export interface TallyPayload {
  tally: Record<string, Record<string, number>>;
  participation: { voted: number; eligible: number };
}
