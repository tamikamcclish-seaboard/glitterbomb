import { api } from './api'
import type {
  WorkItemListDto,
  WorkItemDetailDto,
  CreateWorkItemDto,
  UpdateWorkItemDto,
  TransitionDto,
  CreateUpdateDto,
  NudgeDto,
} from '../types/WorkItem'

const BASE = '/api/work-items'

/** GET /api/work-items — list with optional filters */
export async function getWorkItems(params?: {
  status?: string
  priority?: string
  riskFlag?: string
}): Promise<WorkItemListDto[]> {
  const { data } = await api.get<WorkItemListDto[]>(BASE, { params })
  return data
}

/** GET /api/work-items/:id */
export async function getWorkItem(id: string): Promise<WorkItemDetailDto> {
  const { data } = await api.get<WorkItemDetailDto>(`${BASE}/${id}`)
  return data
}

/** POST /api/work-items */
export async function createWorkItem(
  dto: CreateWorkItemDto
): Promise<WorkItemDetailDto> {
  const { data } = await api.post<WorkItemDetailDto>(BASE, dto)
  return data
}

/** PUT /api/work-items/:id */
export async function updateWorkItem(
  id: string,
  dto: UpdateWorkItemDto
): Promise<WorkItemDetailDto> {
  const { data } = await api.put<WorkItemDetailDto>(`${BASE}/${id}`, dto)
  return data
}

/** DELETE /api/work-items/:id (soft delete) */
export async function deleteWorkItem(id: string): Promise<void> {
  await api.delete(`${BASE}/${id}`)
}

/** POST /api/work-items/:id/transitions */
export async function transitionWorkItem(
  id: string,
  dto: TransitionDto
): Promise<WorkItemDetailDto> {
  const { data } = await api.post<WorkItemDetailDto>(
    `${BASE}/${id}/transitions`,
    dto
  )
  return data
}

/** POST /api/work-items/:id/updates */
export async function logUpdate(
  id: string,
  dto: CreateUpdateDto
): Promise<WorkItemDetailDto> {
  const { data } = await api.post<WorkItemDetailDto>(
    `${BASE}/${id}/updates`,
    dto
  )
  return data
}

/** POST /api/work-items/:id/nudge */
export async function nudgeWorkItem(
  id: string,
  dto?: NudgeDto
): Promise<void> {
  await api.post(`${BASE}/${id}/nudge`, dto ?? {})
}
