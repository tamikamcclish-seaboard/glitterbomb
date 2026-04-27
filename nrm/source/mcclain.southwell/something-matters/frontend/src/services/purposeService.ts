import apiClient from './apiClient';

export interface Purpose {
  id: number;
  name: string;
}

export async function getPurposes(): Promise<Purpose[]> {
  const res = await apiClient.get('/api/purposes');
  return res.data;
}
