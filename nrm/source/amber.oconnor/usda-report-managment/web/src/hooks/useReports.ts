import { useState, useEffect, useCallback, useRef } from 'react'
import { UsdaReport, AddReportPayload, InactivateReportPayload, TriggerResponse, RunStatusResponse } from '../types/reports'
import { apiClient, ApiError } from '../api/apiClient'

export type RunState = {
  runId: string
  status: string // InProgress | Completed | Failed | Cancelled | Unknown
}

export function useReports() {
  const [reports, setReports] = useState<UsdaReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Map of reportId -> latest run state
  const [runStates, setRunStates] = useState<Record<string, RunState>>({})
  const pollTimersRef = useRef<Record<string, ReturnType<typeof setInterval>>>({})

  const fetchReports = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await apiClient.get<UsdaReport[]>('/api/reports')
      setReports(data)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load reports')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchReports() }, [fetchReports])

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      Object.values(pollTimersRef.current).forEach(clearInterval)
    }
  }, [])

  const pollRunStatus = useCallback((reportId: string, runId: string) => {
    // Clear any existing poll for this report
    if (pollTimersRef.current[reportId]) {
      clearInterval(pollTimersRef.current[reportId])
    }

    // Set initial state
    setRunStates(prev => ({ ...prev, [reportId]: { runId, status: 'InProgress' } }))

    // Poll every 10 seconds
    const timer = setInterval(async () => {
      try {
        const data = await apiClient.get<RunStatusResponse>(`/api/reports/runs/${runId}/status`)
        setRunStates(prev => ({ ...prev, [reportId]: { runId, status: data.status } }))

        // Stop polling on terminal states
        if (['Completed', 'Failed', 'Cancelled'].includes(data.status)) {
          clearInterval(pollTimersRef.current[reportId])
          delete pollTimersRef.current[reportId]
        }
      } catch {
        // Don't stop polling on transient errors
      }
    }, 10000)

    pollTimersRef.current[reportId] = timer
  }, [])

  const addReport = useCallback(async (payload: AddReportPayload): Promise<UsdaReport> => {
    return await apiClient.post<UsdaReport>('/api/reports', payload)
  }, [])

  const inactivateReport = useCallback(async (reportId: string, payload: InactivateReportPayload): Promise<void> => {
    await apiClient.post(`/api/reports/${reportId}/inactivate`, payload)
  }, [])

  const triggerReport = useCallback(async (reportId: string): Promise<TriggerResponse> => {
    const result = await apiClient.post<TriggerResponse>(`/api/reports/${reportId}/trigger`, {})
    if (result.triggered && result.runId) {
      pollRunStatus(reportId, result.runId)
    }
    return result
  }, [pollRunStatus])

  return { reports, loading, error, refetch: fetchReports, addReport, inactivateReport, triggerReport, runStates }
}
