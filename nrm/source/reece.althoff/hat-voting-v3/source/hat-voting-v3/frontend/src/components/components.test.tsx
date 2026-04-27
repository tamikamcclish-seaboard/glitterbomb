import { render, screen, fireEvent, act } from '@testing-library/react';
import type { Participant, DrawnEntry } from '../types';
import { AppProvider, useAppContext } from '../context/AppContext';
import { StatusBadge, getParticipantStatus } from './StatusBadge';
import { ConfirmModal } from './ConfirmModal';
import { CelebrationBanner } from './CelebrationBanner';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeParticipant(overrides: Partial<Participant> = {}): Participant {
  return {
    id: 1,
    entra_id: 'abc',
    name: 'Alice',
    in_hat: 1,
    manual_previous_winner: 0,
    ...overrides,
  };
}

function makeDrawn(name: string): DrawnEntry {
  return { id: 1, participant_name: name, draw_order: 1 };
}

/** Renders children inside a real AppProvider and exposes dispatch via callback. */
function renderWithApp(
  ui: React.ReactElement,
  onDispatch?: (dispatch: ReturnType<typeof useAppContext>['dispatch']) => void,
) {
  function DispatchCapture() {
    const { dispatch } = useAppContext();
    if (onDispatch) onDispatch(dispatch);
    return null;
  }
  return render(
    <AppProvider>
      <DispatchCapture />
      {ui}
    </AppProvider>,
  );
}

// ---------------------------------------------------------------------------
// StatusBadge
// ---------------------------------------------------------------------------

describe('StatusBadge', () => {
  it('renders "In Pool" with green color for an eligible participant', () => {
    const p = makeParticipant({ in_hat: 1, manual_previous_winner: 0 });
    render(<StatusBadge participant={p} drawn={[]} />);
    const badge = screen.getByText('In Pool');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveStyle({ color: '#2e7d32' });
  });

  it('renders "Drawn" for a participant whose name is in the drawn list', () => {
    const p = makeParticipant({ name: 'Alice', in_hat: 1 });
    render(<StatusBadge participant={p} drawn={[makeDrawn('Alice')]} />);
    expect(screen.getByText('Drawn')).toBeInTheDocument();
  });

  it('renders "Prev Winner" for a participant with manual_previous_winner=1 who is not drawn', () => {
    const p = makeParticipant({ manual_previous_winner: 1 });
    render(<StatusBadge participant={p} drawn={[]} />);
    expect(screen.getByText('Prev Winner')).toBeInTheDocument();
  });

  it('renders "Out" for a participant with in_hat=0 who is not drawn and not a prev winner', () => {
    const p = makeParticipant({ in_hat: 0, manual_previous_winner: 0 });
    render(<StatusBadge participant={p} drawn={[]} />);
    expect(screen.getByText('Out')).toBeInTheDocument();
  });

  it('"Drawn" takes priority over "Prev Winner" when participant is both drawn and a prev winner', () => {
    const p = makeParticipant({ name: 'Alice', manual_previous_winner: 1 });
    render(<StatusBadge participant={p} drawn={[makeDrawn('Alice')]} />);
    expect(screen.getByText('Drawn')).toBeInTheDocument();
    expect(screen.queryByText('Prev Winner')).not.toBeInTheDocument();
  });
});

describe('getParticipantStatus', () => {
  it('returns "in-pool" for an eligible participant', () => {
    expect(getParticipantStatus(makeParticipant({ in_hat: 1 }), [])).toBe('in-pool');
  });

  it('returns "drawn" when participant name matches a drawn entry', () => {
    const p = makeParticipant({ name: 'Alice' });
    expect(getParticipantStatus(p, [makeDrawn('Alice')])).toBe('drawn');
  });

  it('returns "prev-winner" for manual_previous_winner=1 not in drawn list', () => {
    expect(getParticipantStatus(makeParticipant({ manual_previous_winner: 1 }), [])).toBe('prev-winner');
  });

  it('returns "out" for in_hat=0 not drawn not prev winner', () => {
    expect(getParticipantStatus(makeParticipant({ in_hat: 0 }), [])).toBe('out');
  });

  it('"drawn" takes priority over "prev-winner"', () => {
    const p = makeParticipant({ name: 'Alice', manual_previous_winner: 1 });
    expect(getParticipantStatus(p, [makeDrawn('Alice')])).toBe('drawn');
  });
});

// ---------------------------------------------------------------------------
// ConfirmModal
// ---------------------------------------------------------------------------

describe('ConfirmModal', () => {
  const baseProps = {
    title: 'Delete item',
    message: 'Are you sure you want to delete this?',
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  };

  it('does not render when open=false', () => {
    render(<ConfirmModal {...baseProps} open={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders title and message when open=true', () => {
    render(<ConfirmModal {...baseProps} open={true} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Delete item')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to delete this?')).toBeInTheDocument();
  });

  it('calls onConfirm when the Confirm button is clicked', () => {
    const onConfirm = vi.fn();
    render(<ConfirmModal {...baseProps} open={true} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('calls onCancel when the Cancel button is clicked', () => {
    const onCancel = vi.fn();
    render(<ConfirmModal {...baseProps} open={true} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('calls onCancel when the backdrop is clicked', () => {
    const onCancel = vi.fn();
    render(<ConfirmModal {...baseProps} open={true} onCancel={onCancel} />);
    // Click the backdrop element itself (the outermost dialog div)
    const backdrop = screen.getByRole('dialog');
    fireEvent.click(backdrop, { target: backdrop });
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

// ---------------------------------------------------------------------------
// CelebrationBanner
// ---------------------------------------------------------------------------

describe('CelebrationBanner', () => {
  it('does not render when celebrationFired is false', () => {
    render(
      <AppProvider>
        <CelebrationBanner />
      </AppProvider>,
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('renders the banner after celebrationFired transitions to true', () => {
    // CelebrationBanner uses hasShown ref: first render with celebrationFired=true
    // returns null (hasShown still false), then effect sets hasShown=true.
    // A second re-render is required for the banner to appear.
    // We trigger this by dispatching two actions in sequence.
    let capturedDispatch: ReturnType<typeof useAppContext>['dispatch'];

    renderWithApp(<CelebrationBanner />, (d) => {
      capturedDispatch = d;
    });

    // Step 1: fire celebration — celebrationFired becomes true, effect sets hasShown.current=true
    act(() => {
      capturedDispatch({ type: 'SET_CELEBRATION_FIRED' });
    });

    // Step 2: trigger an unrelated re-render so CelebrationBanner re-evaluates
    // with both celebrationFired=true AND hasShown.current=true
    act(() => {
      capturedDispatch({ type: 'SET_ADMIN', payload: false });
    });

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText(/Winners have been announced/i)).toBeInTheDocument();
  });
});
