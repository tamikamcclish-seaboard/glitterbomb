import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CategoryGroup } from '../../../components/EstimatePanel/CategoryGroup';
import type { EstimateCategoryGroup } from '../../../engine/types';

const mockGroup: EstimateCategoryGroup = {
  category: 'Frontend Development',
  items: [
    { category: 'Frontend Development', subItem: 'React Components', baseHours: 20, adjustedHours: 16 },
    { category: 'Frontend Development', subItem: 'Styling & Layout', baseHours: 10, adjustedHours: 8.5 },
  ],
  subtotal: 24.5,
};

const zeroGroup: EstimateCategoryGroup = {
  category: 'Empty Category',
  items: [],
  subtotal: 0,
};

describe('CategoryGroup', () => {
  it('renders category name and all line items', () => {
    render(<CategoryGroup group={mockGroup} />);

    expect(screen.getByText('Frontend Development')).toBeInTheDocument();
    expect(screen.getByText('React Components')).toBeInTheDocument();
    expect(screen.getByText('Styling & Layout')).toBeInTheDocument();
  });

  it('returns null when group subtotal is 0', () => {
    const { container } = render(<CategoryGroup group={zeroGroup} />);

    expect(container.innerHTML).toBe('');
  });

  it('each line item shows subItem name and adjustedHours', () => {
    render(<CategoryGroup group={mockGroup} />);

    expect(screen.getByText('React Components')).toBeInTheDocument();
    expect(screen.getByText('16.0h')).toBeInTheDocument();
    expect(screen.getByText('Styling & Layout')).toBeInTheDocument();
    expect(screen.getByText('8.5h')).toBeInTheDocument();
  });

  it('displays subtotal', () => {
    render(<CategoryGroup group={mockGroup} />);

    expect(screen.getByText('Subtotal')).toBeInTheDocument();
    expect(screen.getByText('24.5h')).toBeInTheDocument();
  });
});
