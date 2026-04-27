import { useQuery } from '@tanstack/react-query'
import { getWorkItem, getWorkItems } from '../services/workItemService'
import type { WorkItemListDto, WorkItemDetailDto } from '../types/WorkItem'

export interface WorkItemFilters {
  status?: string
  priority?: string
  riskFlag?: string
  search?: string
}

/** List of work items with optional filters */
export function useWorkItems(filters?: WorkItemFilters) {
  return useQuery<WorkItemListDto[], Error>({
    queryKey: ['work-items', filters],
    queryFn: () => getWorkItems(filters),
    staleTime: 30_000,
  })
}

/** Single work item detail */
export function useWorkItem(id: string | undefined) {
  return useQuery<WorkItemDetailDto, Error>({
    queryKey: ['work-items', id],
    queryFn: () => getWorkItem(id!),
    enabled: !!id,
    staleTime: 30_000,
  })
}
