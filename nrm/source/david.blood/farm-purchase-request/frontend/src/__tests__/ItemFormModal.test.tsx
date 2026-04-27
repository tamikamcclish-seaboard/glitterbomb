import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ItemFormModal from '../components/ItemFormModal';
import type { Category, CatalogItem } from '../services/itemService';

const categories: Category[] = [
  { id: 1, name: 'Farm Supplies', icon: 'agriculture', sortOrder: 1, itemCount: 5 },
  { id: 2, name: 'Equipment & Parts', icon: 'build', sortOrder: 2, itemCount: 3 },
];

const existingItem: CatalogItem = {
  id: 1, name: 'Fence Wire', description: 'Heavy-duty wire', categoryId: 1,
  categoryName: 'Farm Supplies', imageUrl: null, isActive: true,
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
};

describe('ItemFormModal', () => {
  const onSave = vi.fn();
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Add Item title when no item passed', () => {
    render(
      <ItemFormModal open={true} onClose={onClose} onSave={onSave} item={null} categories={categories} />,
    );
    expect(screen.getByText('Add Item')).toBeInTheDocument();
  });

  it('renders Edit Item title when item passed', () => {
    render(
      <ItemFormModal open={true} onClose={onClose} onSave={onSave} item={existingItem} categories={categories} />,
    );
    expect(screen.getByText('Edit Item')).toBeInTheDocument();
  });

  it('populates form fields with item data for editing', () => {
    render(
      <ItemFormModal open={true} onClose={onClose} onSave={onSave} item={existingItem} categories={categories} />,
    );
    expect(screen.getByDisplayValue('Fence Wire')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Heavy-duty wire')).toBeInTheDocument();
  });

  it('calls onClose when Cancel button clicked', () => {
    render(
      <ItemFormModal open={true} onClose={onClose} onSave={onSave} item={null} categories={categories} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it('shows validation error when name is empty', async () => {
    render(
      <ItemFormModal open={true} onClose={onClose} onSave={onSave} item={null} categories={categories} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /create item/i }));
    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeInTheDocument();
    });
    expect(onSave).not.toHaveBeenCalled();
  });

  it('renders Create Item button for new items', () => {
    render(
      <ItemFormModal open={true} onClose={onClose} onSave={onSave} item={null} categories={categories} />,
    );
    expect(screen.getByRole('button', { name: /create item/i })).toBeInTheDocument();
  });

  it('renders Save Changes button for editing', () => {
    render(
      <ItemFormModal open={true} onClose={onClose} onSave={onSave} item={existingItem} categories={categories} />,
    );
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
  });

  it('does not render when open is false', () => {
    const { container } = render(
      <ItemFormModal open={false} onClose={onClose} onSave={onSave} item={null} categories={categories} />,
    );
    expect(container.querySelector('[role="dialog"]')).not.toBeInTheDocument();
  });
});
