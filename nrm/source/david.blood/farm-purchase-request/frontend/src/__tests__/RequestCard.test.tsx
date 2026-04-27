import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import RequestCard from '../components/RequestCard';
import type { PurchaseRequest } from '../services/requestService';

const pendingRequest: PurchaseRequest = {
  id: 1,
  submitterId: 'user1',
  submitterName: 'John Doe',
  submitterEmail: 'john@farm.com',
  status: 'pending',
  submittedAt: '2026-04-15T10:00:00Z',
  receivedAt: null,
  lineItems: [
    { id: 1, requestId: 1, itemId: 1, itemName: 'Fence Wire', quantity: 5 },
    { id: 2, requestId: 1, itemId: 2, itemName: 'Gate Hinge', quantity: 10 },
  ],
};

const receivedRequest: PurchaseRequest = {
  id: 2,
  submitterId: 'user2',
  submitterName: 'Jane Smith',
  submitterEmail: 'jane@farm.com',
  status: 'received',
  submittedAt: '2026-04-14T10:00:00Z',
  receivedAt: '2026-04-15T12:00:00Z',
  lineItems: [
    { id: 3, requestId: 2, itemId: 3, itemName: 'Tractor Oil', quantity: 2 },
  ],
};

describe('RequestCard', () => {
  it('renders submitter name', () => {
    render(<RequestCard request={pendingRequest} onMarkReceived={vi.fn()} />);
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('renders submitter initials in avatar', () => {
    render(<RequestCard request={pendingRequest} onMarkReceived={vi.fn()} />);
    expect(screen.getByText('JD')).toBeInTheDocument();
  });

  it('renders item count', () => {
    render(<RequestCard request={pendingRequest} onMarkReceived={vi.fn()} />);
    expect(screen.getByText(/2 items/)).toBeInTheDocument();
  });

  it('renders singular item for 1 line item', () => {
    render(<RequestCard request={receivedRequest} onMarkReceived={vi.fn()} />);
    expect(screen.getByText(/1 item(?!s)/)).toBeInTheDocument();
  });

  it('renders Pending chip for pending request', () => {
    render(<RequestCard request={pendingRequest} onMarkReceived={vi.fn()} />);
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it('renders Received chip for received request', () => {
    render(<RequestCard request={receivedRequest} onMarkReceived={vi.fn()} />);
    expect(screen.getByText('Received')).toBeInTheDocument();
  });

  it('shows Mark as Received button for pending requests on expand', () => {
    render(<RequestCard request={pendingRequest} onMarkReceived={vi.fn()} />);
    // Expand the card by clicking on the content area
    fireEvent.click(screen.getByText('John Doe'));
    expect(screen.getByRole('button', { name: /mark as received/i })).toBeInTheDocument();
  });

  it('does not show Mark as Received for received requests on expand', () => {
    render(<RequestCard request={receivedRequest} onMarkReceived={vi.fn()} />);
    fireEvent.click(screen.getByText('Jane Smith'));
    expect(screen.queryByRole('button', { name: /mark as received/i })).not.toBeInTheDocument();
  });

  it('shows line items when expanded', () => {
    render(<RequestCard request={pendingRequest} onMarkReceived={vi.fn()} />);
    fireEvent.click(screen.getByText('John Doe'));
    expect(screen.getByText('Fence Wire')).toBeInTheDocument();
    expect(screen.getByText('Gate Hinge')).toBeInTheDocument();
  });

  it('calls onMarkReceived when button clicked', () => {
    const handler = vi.fn();
    render(<RequestCard request={pendingRequest} onMarkReceived={handler} />);
    fireEvent.click(screen.getByText('John Doe'));
    fireEvent.click(screen.getByRole('button', { name: /mark as received/i }));
    expect(handler).toHaveBeenCalledWith(1);
  });
});
