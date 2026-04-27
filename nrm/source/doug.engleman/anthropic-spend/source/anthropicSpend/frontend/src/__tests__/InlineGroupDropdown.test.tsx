// Verifies: SPEC.md F26 — inline group assignment dropdown per key row

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InlineGroupDropdown } from '../components/InlineGroupDropdown';
import type { Group } from '../store/groupStore';

// ── fixtures ─────────────────────────────────────────────────────────────────

const groups: Group[] = [
  { id: 'grp-1', name: 'Production', createdAt: '2025-01-01T00:00:00Z' },
  { id: 'grp-2', name: 'Staging',    createdAt: '2025-01-02T00:00:00Z' },
];

// ── helpers ──────────────────────────────────────────────────────────────────

function renderDropdown(overrides: Partial<Parameters<typeof InlineGroupDropdown>[0]> = {}) {
  const props = {
    keyId: 'key-abc123',
    currentGroupId: null,
    groups,
    onChange: vi.fn(),
    ...overrides,
  };
  return { ...render(<InlineGroupDropdown {...props} />), props };
}

// ── tests ─────────────────────────────────────────────────────────────────────

describe('InlineGroupDropdown', () => {
  it('renders select with aria-label="Assign group"', () => {
    // Arrange + Act
    renderDropdown();

    // Assert
    expect(screen.getByRole('combobox', { name: 'Assign group' })).toBeInTheDocument();
  });

  it('renders "— Ungrouped —" as first option', () => {
    // Arrange + Act
    renderDropdown();

    // Assert
    expect(screen.getByRole('option', { name: '— Ungrouped —' })).toBeInTheDocument();
  });

  it('renders each group name as an option', () => {
    // Arrange + Act
    renderDropdown();

    // Assert
    expect(screen.getByRole('option', { name: 'Production' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Staging' })).toBeInTheDocument();
  });

  it('calls onChange with keyId and new groupId when selection changes', async () => {
    // Arrange
    const user = userEvent.setup();
    const { props } = renderDropdown({ currentGroupId: null });

    // Act — select "Production" (grp-1)
    await user.selectOptions(screen.getByRole('combobox'), 'grp-1');

    // Assert
    expect(props.onChange).toHaveBeenCalledWith('key-abc123', 'grp-1');
  });

  it('calls onChange with null when "— Ungrouped —" is selected', async () => {
    // Arrange
    const user = userEvent.setup();
    const { props } = renderDropdown({ currentGroupId: 'grp-1' });

    // Act — select the empty/ungrouped option
    await user.selectOptions(screen.getByRole('combobox'), '');

    // Assert
    expect(props.onChange).toHaveBeenCalledWith('key-abc123', null);
  });
});
