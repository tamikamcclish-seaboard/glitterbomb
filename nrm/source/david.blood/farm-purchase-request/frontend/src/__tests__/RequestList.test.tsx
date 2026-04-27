import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import RequestList from '../components/RequestList';
import { ToastProvider } from '../hooks/useToast';
import type { PurchaseRequest } from '../services/requestService';

vi.mock('../services/requestService', () => ({
  getRequests: vi.fn(),
  markReceived: vi.fn(),
}));

import { getRequests } from '../services/requestService';

const mockRequests: PurchaseRequest[] = [
  {
    id: 1, submitterId: 'user1', submitterName: 'John Doe', submitterEmail: 'john@farm.com',
    status: 'pending', submittedAt: '2026-04-15T10:00:00Z', receivedAt: null,
    lineItems: [
      { id: 1, requestId: 1, itemId: 1, itemName: 'Fence Wire', quantity: 5 },
    ],
  },
  {
    id: 2, submitterId: 'user2', submitterName: 'Jane Smith', submitterEmail: 'jane@farm.com',
    status: 'received', submittedAt: '2026-04-14T10:00:00Z', receivedAt: '2026-04-15T12:00:00Z',
    lineItems: [
      { id: 2, requestId: 2, itemId: 3, itemName: 'Tractor Oil', quantity: 2 },
    ],
  },
];

function renderList() {
  return render(
    <ToastProvider>
      <RequestList />
    </ToastProvider>,
  );
}

describe('RequestList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getRequests as ReturnType<typeof vi.fn>).mockResolvedValue(mockRequests);
  });

  it('renders the Purchase Requests heading', () => {
    renderList();
    expect(screen.getByText('Purchase Requests')).toBeInTheDocument();
  });

  it('shows loading state initially', () => {
    (getRequests as ReturnType<typeof vi.fn>).mockReturnValue(new Promise(() => {}));
    renderList();
    expect(screen.getByText('Loading requestsΓÇª')).toBeInTheDocument();
  });

  it('loads and displays request cards', async () => {
    renderList();
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
  });

  it('shows empty state when no requests', async () => {
    (getRequests as ReturnType<typeof vi.fn>).mockResolvedValue([]);
    renderList();
    await waitFor(() => {
      expect(screen.getByText('No purchase requests found.')).toBeInTheDocument();
    });
  });

  it('renders Pending and Received status chips', async () => {
    renderList();
    await waitFor(() => {
      expect(screen.getByText('Pending')).toBeInTheDocument();
    });
    expect(screen.getByText('Received')).toBeInTheDocument();
  });
});
