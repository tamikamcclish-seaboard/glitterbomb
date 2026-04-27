import apiClient from './apiClient';

export interface RequestLineItem {
  itemId: number;
  quantity: number;
}

export async function submitRequest(items: RequestLineItem[]): Promise<void> {
  await apiClient.post('/api/requests', { items });
}

// ΓöÇΓöÇ Admin endpoints ΓöÇΓöÇ

export interface RequestLineItemDetail {
  id: number;
  requestId: number;
  itemId: number;
  itemName: string;
  quantity: number;
}

export interface PurchaseRequest {
  id: number;
  submitterId: string;
  submitterName: string;
  submitterEmail: string;
  status: string;
  submittedAt: string;
  receivedAt: string | null;
  lineItems: RequestLineItemDetail[];
}

export async function getRequests(): Promise<PurchaseRequest[]> {
  const res = await apiClient.get<PurchaseRequest[]>('/api/admin/requests');
  return res.data;
}

export async function markReceived(id: number): Promise<void> {
  await apiClient.patch(`/api/admin/requests/${id}/received`);
}
