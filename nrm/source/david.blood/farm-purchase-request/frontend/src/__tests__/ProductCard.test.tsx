import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ProductCard from '../components/ProductCard';
import type { CatalogItem } from '../services/itemService';

const item: CatalogItem = {
  id: 1,
  name: 'Fence Wire',
  description: 'Heavy-duty galvanized wire',
  categoryId: 1,
  categoryName: 'Farm Supplies',
  imageUrl: null,
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('ProductCard', () => {
  it('renders item name', () => {
    render(<ProductCard item={item} />);
    expect(screen.getByText('Fence Wire')).toBeInTheDocument();
  });

  it('renders item description', () => {
    render(<ProductCard item={item} />);
    expect(screen.getByText('Heavy-duty galvanized wire')).toBeInTheDocument();
  });

  it('renders category chip', () => {
    render(<ProductCard item={item} />);
    expect(screen.getByText('Farm Supplies')).toBeInTheDocument();
  });

  it('renders Add to Cart button when handler provided', () => {
    render(<ProductCard item={item} onAddToCart={() => {}} />);
    expect(screen.getByRole('button', { name: /add to cart/i })).toBeInTheDocument();
  });

  it('does not render Add to Cart button when no handler', () => {
    render(<ProductCard item={item} />);
    expect(screen.queryByRole('button', { name: /add to cart/i })).not.toBeInTheDocument();
  });

  it('calls onAddToCart with item when clicked', () => {
    const handler = vi.fn();
    render(<ProductCard item={item} onAddToCart={handler} />);
    fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));
    expect(handler).toHaveBeenCalledWith(item);
  });
});
