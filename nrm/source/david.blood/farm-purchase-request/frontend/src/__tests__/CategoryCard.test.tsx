import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import CategoryCard from '../components/CategoryCard';
import type { Category } from '../services/itemService';

function renderCard(category: Category) {
  return render(
    <MemoryRouter>
      <CategoryCard category={category} />
    </MemoryRouter>,
  );
}

describe('CategoryCard', () => {
  const category: Category = {
    id: 1,
    name: 'Farm Supplies',
    icon: 'agriculture',
    sortOrder: 1,
    itemCount: 5,
  };

  it('renders category name', () => {
    renderCard(category);
    expect(screen.getByText('Farm Supplies')).toBeInTheDocument();
  });

  it('renders item count', () => {
    renderCard(category);
    expect(screen.getByText('5 items')).toBeInTheDocument();
  });

  it('renders singular "item" for count of 1', () => {
    renderCard({ ...category, itemCount: 1 });
    expect(screen.getByText('1 item')).toBeInTheDocument();
  });

  it('renders as a clickable card', () => {
    renderCard(category);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });
});
