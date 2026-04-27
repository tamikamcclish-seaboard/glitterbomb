import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createWorkItem,
  updateWorkItem,
  deleteWorkItem,
  transitionWorkItem,
  logUpdate,
  nudgeWorkItem,
} from '../services/workItemService'
import type {
  CreateWorkItemDto,
  UpdateWorkItemDto,
  TransitionDto,
  CreateUpdateDto,
  NudgeDto,
} from '../types/WorkItem'

function useInvalidateWorkItems() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ['work-items'] })
}

export function useCreateWorkItem() {
  const invalidate = useInvalidateWorkItems()
  return useMutation({
    mutationFn: (dto: CreateWorkItemDto) => createWorkItem(dto),
    onSuccess: invalidate,
  })
}

export function useUpdateWorkItem() {
  const invalidate = useInvalidateWorkItems()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateWorkItemDto }) =>
      updateWorkItem(id, dto),
    onSuccess: invalidate,
  })
}

export function useSoftDeleteWorkItem() {
  const invalidate = useInvalidateWorkItems()
  return useMutation({
    mutationFn: (id: string) => deleteWorkItem(id),
    onSuccess: invalidate,
  })
}

export function useTransitionWorkItem() {
  const invalidate = useInvalidateWorkItems()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: TransitionDto }) =>
      transitionWorkItem(id, dto),
    onSuccess: invalidate,
  })
}

export function useLogUpdate() {
  const invalidate = useInvalidateWorkItems()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: CreateUpdateDto }) =>
      logUpdate(id, dto),
    onSuccess: invalidate,
  })
}

export function useNudge() {
  const invalidate = useInvalidateWorkItems()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto?: NudgeDto }) =>
      nudgeWorkItem(id, dto),
    onSuccess: invalidate,
  })
}
