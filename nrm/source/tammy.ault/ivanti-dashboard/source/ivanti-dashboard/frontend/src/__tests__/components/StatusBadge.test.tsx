import { describe, it, expect } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import theme from '../../theme';
import StatusBadge from '../../components/StatusBadge';

function renderBadge(status: string) {
  return render(
    <ThemeProvider theme={theme}>
      <StatusBadge status={status} />
    </ThemeProvider>,
  );
}

/** Return the Emotion CSS class set on the MuiChip root for the given status. */
function getChipClassName(status: string): string {
  const { container } = renderBadge(status);
  const chip = container.querySelector('.MuiChip-root') as HTMLElement;
  expect(chip).toBeTruthy();
  const cls = chip.className;
  cleanup();
  return cls;
}

describe('StatusBadge', () => {
  // ── Red group: Open, Active ────────────────────────────────
  it('renders badge for "Open" status', () => {
    renderBadge('Open');
    expect(screen.getByText('Open')).toBeInTheDocument();
  });

  it('renders badge for "Active" status (same color group as Open)', () => {
    renderBadge('Active');
    expect(screen.getByText('Active')).toBeInTheDocument();
    // Open and Active share the same color mapping → identical Emotion classes
    const openCls = getChipClassName('Open');
    const activeCls = getChipClassName('Active');
    expect(openCls).toBe(activeCls);
  });

  // ── Orange group: In Progress, Under Investigation ─────────
  it('renders badge for "In Progress" status', () => {
    renderBadge('In Progress');
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    // In Progress group should differ from the red (Open) group
    const openCls = getChipClassName('Open');
    const progressCls = getChipClassName('In Progress');
    expect(progressCls).not.toBe(openCls);
  });

  it('renders badge for "Under Investigation" status (same group as In Progress)', () => {
    renderBadge('Under Investigation');
    expect(screen.getByText('Under Investigation')).toBeInTheDocument();
    const progressCls = getChipClassName('In Progress');
    const investigationCls = getChipClassName('Under Investigation');
    expect(investigationCls).toBe(progressCls);
  });

  // ── Green group: Resolved, Root Cause Identified ───────────
  it('renders badge for "Resolved" status', () => {
    renderBadge('Resolved');
    expect(screen.getByText('Resolved')).toBeInTheDocument();
    const openCls = getChipClassName('Open');
    const resolvedCls = getChipClassName('Resolved');
    expect(resolvedCls).not.toBe(openCls);
  });

  it('renders badge for "Root Cause Identified" status (same group as Resolved)', () => {
    renderBadge('Root Cause Identified');
    expect(screen.getByText('Root Cause Identified')).toBeInTheDocument();
    const resolvedCls = getChipClassName('Resolved');
    const rcaCls = getChipClassName('Root Cause Identified');
    expect(rcaCls).toBe(resolvedCls);
  });

  // ── Gray group: Closed ─────────────────────────────────────
  it('renders badge for "Closed" status', () => {
    renderBadge('Closed');
    expect(screen.getByText('Closed')).toBeInTheDocument();
    const openCls = getChipClassName('Open');
    const closedCls = getChipClassName('Closed');
    expect(closedCls).not.toBe(openCls);
  });

  // ── Text label always rendered ─────────────────────────────
  it('always renders the text label', () => {
    renderBadge('Open');
    expect(screen.getByText('Open')).toBeInTheDocument();
  });

  // ── Unknown status → gray fallback ─────────────────────────
  it('renders gray fallback for unknown status', () => {
    renderBadge('SomeUnknownStatus');
    expect(screen.getByText('SomeUnknownStatus')).toBeInTheDocument();
    // Unknown defaults to gray (#F0F0F0 / #757575) — same as Closed
    const closedCls = getChipClassName('Closed');
    const unknownCls = getChipClassName('SomeUnknownStatus');
    expect(unknownCls).toBe(closedCls);
  });

  // ── Case-insensitive matching ──────────────────────────────
  it('handles case-insensitive matching', () => {
    renderBadge('OPEN');
    expect(screen.getByText('OPEN')).toBeInTheDocument();
    // "OPEN" should map to the same colors as "Open"
    const openCls = getChipClassName('Open');
    const upperCls = getChipClassName('OPEN');
    expect(upperCls).toBe(openCls);
  });
});
