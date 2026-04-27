import apiClient from './apiClient';

export interface Category {
  id: number;
  name: string;
  icon: string;
  sortOrder: number;
  itemCount: number;
}

export interface CatalogItem {
  id: number;
  name: string;
  description: string | null;
  categoryId: number;
  categoryName: string;
  imageUrl: string | null;
  allowedFarmTypes: string | null;
  allowedFarmSizes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function getCategories(): Promise<Category[]> {
  const res = await apiClient.get<Category[]>('/api/categories');
  return res.data;
}

export async function getItems(category?: number, search?: string, farmType?: string, farmSize?: string): Promise<CatalogItem[]> {
  const params: Record<string, string | number> = {};
  if (category) params.category = category;
  if (search) params.search = search;
  if (farmType) params.farmType = farmType;
  if (farmSize) params.farmSize = farmSize;
  const res = await apiClient.get<CatalogItem[]>('/api/items', { params });
  return res.data;
}

export async function getItemById(id: number): Promise<CatalogItem> {
  const res = await apiClient.get<CatalogItem>(`/api/items/${id}`);
  return res.data;
}

// ΓöÇΓöÇ Admin endpoints ΓöÇΓöÇ

export async function getAdminItems(): Promise<CatalogItem[]> {
  const res = await apiClient.get<CatalogItem[]>('/api/admin/items');
  return res.data;
}

export interface CreateItemPayload {
  name: string;
  description?: string;
  categoryId: number;
  imageUrl?: string;
  allowedFarmTypes?: string;
  allowedFarmSizes?: string;
}

export interface UpdateItemPayload {
  name: string;
  description?: string;
  categoryId: number;
  imageUrl?: string;
  allowedFarmTypes?: string;
  allowedFarmSizes?: string;
}

export async function createItem(payload: CreateItemPayload): Promise<CatalogItem> {
  const res = await apiClient.post<CatalogItem>('/api/admin/items', payload);
  return res.data;
}

export async function updateItem(id: number, payload: UpdateItemPayload): Promise<CatalogItem> {
  const res = await apiClient.put<CatalogItem>(`/api/admin/items/${id}`, payload);
  return res.data;
}

export async function toggleItemActive(id: number, isActive: boolean): Promise<void> {
  await apiClient.patch(`/api/admin/items/${id}/active`, { isActive });
}
