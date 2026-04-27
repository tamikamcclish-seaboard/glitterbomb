import { api } from './api'
import type { SettingsDto, UpdateSettingsDto } from '../types/Settings'

/** GET /api/settings */
export async function getSettings(): Promise<SettingsDto> {
  const { data } = await api.get<SettingsDto>('/api/settings')
  return data
}

/** PUT /api/settings */
export async function updateSettings(
  dto: UpdateSettingsDto
): Promise<SettingsDto> {
  const { data } = await api.put<SettingsDto>('/api/settings', dto)
  return data
}
