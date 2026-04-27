import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CatalogTable from '../components/CatalogTable';
import { ToastProvider } from '../hooks/useToast';
import type { CatalogItem } from '../services/itemService';

// Mock the service module
vi.mock('../services/itemService', () => ({
  getAdminItems: vi.fn(),
  toggleItemActive: vi.fn(),
}));

import { getAdminItems, toggleItemActive } from '../services/itemService';

const mockItems: CatalogItem[] = [
  {
    id: 1, name: 'Fence Wire', description: 'Heavy-duty wire', categoryId: 1,
    categoryName: 'Farm Supplies', imageUrl: null, isActive: true,
    createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 2, name: 'Old Pipe', description: 'Deprecated', categoryId: 1,
    categoryName: 'Farm Supplies', imageUrl: null, isActive: false,
    createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
  },
];

function renderTable(onEdit = vi.fn(), onAdd = vi.fn(), refreshKey = 0) {
  return render(
    <ToastProvider>
      <CatalogTable onEdit={onEdit} onAdd={onAdd} refreshKey={refreshKey} />
    </ToastProvider>,
  );
}

describe('CatalogTable', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getAdminItems as ReturnType<typeof vi.fn>).mockResolvedValue(mockItems);
    (toggleItemActive as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
  });

  it('renders the Catalog Management heading', async () => {
    renderTable();
    expect(screen.getByText('Catalog Management')).toBeInTheDocument();
  });

  it('loads and displays items', async () => {
    renderTable();
    await waitFor(() => {
      expect(screen.getByText('Fence Wire')).toBeInTheDocument();
    });
    expect(screen.getByText('Old Pipe')).toBeInTheDocument();
  });

  it('renders Add Item button', () => {
    renderTable();
    expect(screen.getByRole('button', { name: /add item/i })).toBeInTheDocument();
  });

  it('calls onAdd when Add Item button clicked', () => {
    const onAdd = vi.fn();
    renderTable(vi.fn(), onAdd);
    fireEvent.click(screen.getByRole('button', { name: /add item/i }));
    expect(onAdd).toHaveBeenCalled();
  });

  it('shows loading state initially', () => {
    (getAdminItems as ReturnType<typeof vi.fn>).mockReturnValue(new Promise(() => {})); // never resolves
    renderTable();
    expect(screen.getByText('Loading itemsΓÇª')).toBeInTheDocument();
  });

  it('shows empty state when no items', async () => {
    (getAdminItems as ReturnType<typeof vi.fn>).mockResolvedValue([]);
    renderTable();
    await waitFor(() => {
      expect(screen.getByText('No catalog items found.')).toBeInTheDocument();
    });
  });

  it('renders Active/Inactive status chips', async () => {
    renderTable();
    await waitFor(() => {
      expect(screen.getByText('Active')).toBeInTheDocument();
    });
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });
});
