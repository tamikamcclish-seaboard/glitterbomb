// Verifies: SPEC.md F20 — top-N keys table shows spend bars and values
// Verifies: SPEC.md F17 — empty state shown when no key data

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TopKeysTable } from '../components/TopKeysTable';
import type { KeySummary } from '../store/spendStore';

// ── fixtures ─────────────────────────────────────────────────────────────────

const threeKeys: KeySummary[] = [
  { id: 'sk-ant-admin-AAAA111111111111', spendUsd: 10.0, displayName: 'Key Alpha', groupId: null, groupName: null },
  { id: 'sk-ant-admin-BBBB222222222222', spendUsd: 5.0,  displayName: 'Key Beta',  groupId: null, groupName: null },
  { id: 'sk-ant-admin-CCCC333333333333', spendUsd: 2.5,  displayName: 'Key Gamma', groupId: null, groupName: null },
];

// ── tests ─────────────────────────────────────────────────────────────────────

describe('TopKeysTable', () => {
  it('renders "No key data available" when keys array is empty', () => {
    // Arrange + Act
    render(<TopKeysTable keys={[]} />);

    // Assert
    expect(screen.getByText('No key data available')).toBeInTheDocument();
  });

  it('renders 3 spend value cells when given 3 keys', () => {
    // Arrange + Act
    render(<TopKeysTable keys={threeKeys} />);

    // Assert — each key's formatted spend value is present
    expect(screen.getByText('$10.0000')).toBeInTheDocument();
    expect(screen.getByText('$5.0000')).toBeInTheDocument();
    expect(screen.getByText('$2.5000')).toBeInTheDocument();
  });

  it('renders displayName for each key row', () => {
    // Arrange + Act
    render(<TopKeysTable keys={threeKeys} />);

    // Assert
    expect(screen.getByText('Key Alpha')).toBeInTheDocument();
    expect(screen.getByText('Key Beta')).toBeInTheDocument();
    expect(screen.getByText('Key Gamma')).toBeInTheDocument();
  });

  it('highest-spend key bar has 100% width', () => {
    // Arrange + Act
    const { container } = render(<TopKeysTable keys={threeKeys} />);

    // Assert — first bar (highest spend = 10.0 / max 10.0 = 100%)
    const bars = container.querySelectorAll('.bg-primary.h-2.rounded-full');
    expect(bars[0]).toHaveStyle({ width: '100%' });
  });

  it('second key bar has 50% width relative to max', () => {
    // Arrange + Act
    const { container } = render(<TopKeysTable keys={threeKeys} />);

    // Assert — second bar (5.0 / 10.0 = 50%)
    const bars = container.querySelectorAll('.bg-primary.h-2.rounded-full');
    expect(bars[1]).toHaveStyle({ width: '50%' });
  });
});
