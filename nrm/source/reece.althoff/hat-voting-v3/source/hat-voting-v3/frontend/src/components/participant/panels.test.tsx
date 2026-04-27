import { render, screen } from '@testing-library/react';
import type {
  AppState,
  ClientPrincipal,
  Participant,
  DrawnEntry,
  Category,
  Vote,
  Settings,
} from '../../types';

// ---------------------------------------------------------------------------
// Module mocks — vi.mock is hoisted by Vitest above import statements
// ---------------------------------------------------------------------------

vi.mock('../../context/AppContext', () => ({
  useAppContext: vi.fn(),
}));

vi.mock('../../api', () => ({
  castVote: vi.fn().mockResolvedValue({ ok: true }),
}));

// These imports resolve to the mocked versions
import { useAppContext } from '../../context/AppContext';
import { PoolPanel } from './PoolPanel';
import { DrawnPanel } from './DrawnPanel';
import { VotingPanel } from './VotingPanel';
import { WinnersPanel } from './WinnersPanel';

// ---------------------------------------------------------------------------
// Factory helpers
// ---------------------------------------------------------------------------

function makeSettings(overrides: Partial<Settings> = {}): Settings {
  return {
    current_week: 1,
    voting_open: false,
    winners_announced: false,
    voting_mode: 'free_vote',
    exclude_previous_winners: false,
    ...overrides,
  };
}

function makeParticipant(overrides: Partial<Participant> = {}): Participant {
  return {
    id: 1,
    entra_id: 'user1',
    name: 'Alice',
    in_hat: 1,
    manual_previous_winner: 0,
    ...overrides,
  };
}

function makeDrawnEntry(id: number, name: string, order: number): DrawnEntry {
  return { id, participant_name: name, draw_order: order };
}

function makeCategory(id: number, name: string): Category {
  return { id, name };
}

function makeVote(overrides: Partial<Vote> = {}): Vote {
  return {
    id: 1,
    category_id: 1,
    voter_name: 'Bob',
    voted_for_name: 'Alice',
    ...overrides,
  };
}

function makeState(overrides: Partial<AppState> = {}): AppState {
  return {
    settings: makeSettings(),
    participants: [],
    drawn: [],
    categories: [],
    votes: [],
    history: [],
    ...overrides,
  };
}

function makeUser(userDetails: string): ClientPrincipal {
  return { userId: 'u1', userDetails, identityProvider: 'aad' };
}

/** Pre-seed what useAppContext() returns for the next render. */
function setContext(state: AppState | null, currentUser: ClientPrincipal | null = null) {
  vi.mocked(useAppContext).mockReturnValue({
    serverState: state,
    currentUser,
    currentView: 'participant',
    celebrationFired: false,
    isAdmin: false,
    dispatch: vi.fn(),
  });
}

// ---------------------------------------------------------------------------
// PoolPanel
// ---------------------------------------------------------------------------

describe('PoolPanel', () => {
  it('renders "No participants in the hat" when pool is empty', () => {
    // Arrange
    setContext(makeState({ participants: [] }));
    // Act
    render(<PoolPanel />);
    // Assert
    expect(screen.getByText('No participants in the hat.')).toBeInTheDocument();
  });

  it('renders participant names sorted alphabetically', () => {
    // Arrange — seed Charlie, Alice, Bob (unsorted)
    const participants = [
      makeParticipant({ id: 1, name: 'Charlie', in_hat: 1 }),
      makeParticipant({ id: 2, name: 'Alice', in_hat: 1 }),
      makeParticipant({ id: 3, name: 'Bob', in_hat: 1 }),
    ];
    setContext(makeState({ participants }));
    // Act
    render(<PoolPanel />);
    // Assert — list items should be in alphabetical order
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Alice');
    expect(items[1]).toHaveTextContent('Bob');
    expect(items[2]).toHaveTextContent('Charlie');
  });

  it('shows only participants with in_hat=1', () => {
    // Arrange
    const participants = [
      makeParticipant({ id: 1, name: 'Alice', in_hat: 1 }),
      makeParticipant({ id: 2, name: 'Bob', in_hat: 0 }),
    ];
    setContext(makeState({ participants }));
    // Act
    render(<PoolPanel />);
    // Assert
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.queryByText('Bob')).not.toBeInTheDocument();
  });

  it('does NOT show Prev Winner badge when exclude_previous_winners=false', () => {
    // Arrange — manual_previous_winner=1 but setting is off
    const participants = [
      makeParticipant({ id: 1, name: 'Alice', in_hat: 1, manual_previous_winner: 1 }),
    ];
    setContext(makeState({
      participants,
      settings: makeSettings({ exclude_previous_winners: false }),
    }));
    // Act
    render(<PoolPanel />);
    // Assert
    expect(screen.queryByText('Prev Winner')).not.toBeInTheDocument();
  });

  it('shows Prev Winner badge when manual_previous_winner=1 AND exclude_previous_winners=true', () => {
    // Arrange
    const participants = [
      makeParticipant({ id: 1, name: 'Alice', in_hat: 1, manual_previous_winner: 1 }),
    ];
    setContext(makeState({
      participants,
      drawn: [],
      settings: makeSettings({ exclude_previous_winners: true }),
    }));
    // Act
    render(<PoolPanel />);
    // Assert — StatusBadge should render "Prev Winner"
    expect(screen.getByText('Prev Winner')).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// DrawnPanel
// ---------------------------------------------------------------------------

describe('DrawnPanel', () => {
  it('renders nothing when drawn list is empty', () => {
    // Arrange
    setContext(makeState({ drawn: [] }));
    // Act
    const { container } = render(<DrawnPanel />);
    // Assert
    expect(container.firstChild).toBeNull();
  });

  it('renders drawn participants in the order supplied', () => {
    // Arrange — Charlie drawn first, Alice drawn second
    setContext(makeState({
      drawn: [
        makeDrawnEntry(1, 'Charlie', 1),
        makeDrawnEntry(2, 'Alice', 2),
      ],
    }));
    // Act
    render(<DrawnPanel />);
    // Assert — ordered list items preserve draw order
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Charlie');
    expect(items[1]).toHaveTextContent('Alice');
  });
});

// ---------------------------------------------------------------------------
// VotingPanel
// ---------------------------------------------------------------------------

describe('VotingPanel', () => {
  it('renders nothing when voting_open=false', () => {
    // Arrange
    setContext(makeState({
      settings: makeSettings({ voting_open: false }),
      drawn: [makeDrawnEntry(1, 'Alice', 1)],
      categories: [makeCategory(1, 'Best Performer')],
      votes: [],
    }), makeUser('Bob'));
    // Act
    const { container } = render(<VotingPanel />);
    // Assert
    expect(container.firstChild).toBeNull();
  });

  it('renders a radio input for each drawn participant per category when voting_open=true', () => {
    // Arrange
    setContext(makeState({
      settings: makeSettings({ voting_open: true, voting_mode: 'free_vote' }),
      drawn: [makeDrawnEntry(1, 'Alice', 1), makeDrawnEntry(2, 'Bob', 2)],
      categories: [makeCategory(1, 'Best Performer')],
      votes: [],
    }), makeUser('Charlie'));
    // Act
    render(<VotingPanel />);
    // Assert — one fieldset with two radio options
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(screen.getByDisplayValue('Alice')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Bob')).toBeInTheDocument();
  });

  it('disables own-name radio and leaves others enabled when voting_mode=cant_self_vote', () => {
    // Arrange — currentUser is Alice, who is also drawn
    setContext(makeState({
      settings: makeSettings({ voting_open: true, voting_mode: 'cant_self_vote' }),
      drawn: [makeDrawnEntry(1, 'Alice', 1), makeDrawnEntry(2, 'Bob', 2)],
      categories: [makeCategory(1, 'Best Performer')],
      votes: [],
    }), makeUser('Alice'));
    // Act
    render(<VotingPanel />);
    // Assert
    expect(screen.getByDisplayValue('Alice')).toBeDisabled();
    expect(screen.getByDisplayValue('Bob')).not.toBeDisabled();
  });

  it('shows "You have been drawn" message when mode=drawn_cant_vote and user is in drawn list', () => {
    // Arrange — currentUser Alice is in drawn list
    setContext(makeState({
      settings: makeSettings({ voting_open: true, voting_mode: 'drawn_cant_vote' }),
      drawn: [makeDrawnEntry(1, 'Alice', 1), makeDrawnEntry(2, 'Bob', 2)],
      categories: [makeCategory(1, 'Best Performer')],
      votes: [],
    }), makeUser('Alice'));
    // Act
    render(<VotingPanel />);
    // Assert
    expect(screen.getByText(/You have been drawn/)).toBeInTheDocument();
  });

  it('shows radio for all drawn participants with no restrictions in free_vote mode', () => {
    // Arrange — currentUser is also in drawn list but free_vote applies no restrictions
    setContext(makeState({
      settings: makeSettings({ voting_open: true, voting_mode: 'free_vote' }),
      drawn: [makeDrawnEntry(1, 'Alice', 1), makeDrawnEntry(2, 'Bob', 2)],
      categories: [makeCategory(1, 'Best Performer')],
      votes: [],
    }), makeUser('Alice'));
    // Act
    render(<VotingPanel />);
    // Assert — 2 radios, none disabled
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    radios.forEach(r => expect(r).not.toBeDisabled());
  });
});

// ---------------------------------------------------------------------------
// WinnersPanel
// ---------------------------------------------------------------------------

describe('WinnersPanel', () => {
  it('renders nothing when winners_announced=false', () => {
    // Arrange
    setContext(makeState({
      settings: makeSettings({ winners_announced: false }),
    }));
    // Act
    const { container } = render(<WinnersPanel />);
    // Assert
    expect(container.firstChild).toBeNull();
  });

  it('renders the category name and winner computed from votes', () => {
    // Arrange — Alice receives 2 votes in "Best Performer"
    setContext(makeState({
      settings: makeSettings({ winners_announced: true }),
      categories: [makeCategory(1, 'Best Performer')],
      votes: [
        makeVote({ id: 1, category_id: 1, voter_name: 'Bob', voted_for_name: 'Alice' }),
        makeVote({ id: 2, category_id: 1, voter_name: 'Charlie', voted_for_name: 'Alice' }),
      ],
    }));
    // Act
    render(<WinnersPanel />);
    // Assert
    expect(screen.getByText('Best Performer')).toBeInTheDocument();
    expect(screen.getByText(/Alice/)).toBeInTheDocument();
    expect(screen.getByText(/2 votes/)).toBeInTheDocument();
  });

  it('shows "No votes cast" when a category has no votes', () => {
    // Arrange — category 2 "Most Helpful" has no votes
    setContext(makeState({
      settings: makeSettings({ winners_announced: true }),
      categories: [makeCategory(1, 'Best Performer'), makeCategory(2, 'Most Helpful')],
      votes: [
        makeVote({ id: 1, category_id: 1, voter_name: 'Bob', voted_for_name: 'Alice' }),
      ],
    }));
    // Act
    render(<WinnersPanel />);
    // Assert — "Most Helpful" category should show "No votes cast"
    expect(screen.getByText('No votes cast')).toBeInTheDocument();
  });
});
