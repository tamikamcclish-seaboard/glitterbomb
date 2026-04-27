import apiClient from './apiClient';

export interface Contact {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  department?: string;
  isActive: boolean;
}

export async function getActiveContacts(): Promise<Contact[]> {
  const res = await apiClient.get('/api/contacts/active');
  return res.data;
}

export async function getAllContacts(): Promise<Contact[]> {
  const res = await apiClient.get('/api/contacts');
  return res.data;
}

export async function createContact(
  data: Omit<Contact, 'id' | 'isActive'>,
): Promise<Contact> {
  const res = await apiClient.post('/api/contacts', data);
  return res.data;
}

export async function updateContact(
  id: number,
  data: Omit<Contact, 'id' | 'isActive'>,
): Promise<Contact> {
  const res = await apiClient.put(`/api/contacts/${id}`, data);
  return res.data;
}

export async function toggleContactStatus(id: number): Promise<Contact> {
  const res = await apiClient.patch(`/api/contacts/${id}/status`);
  return res.data;
}
