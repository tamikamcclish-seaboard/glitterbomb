import { useState, useEffect, useCallback } from 'react'
import { InactiveReportView } from '../types/reports'
import { apiClient, ApiError } from '../api/apiClient'

export function useInactiveReports() {
  const [reports, setReports] = useState<InactiveReportView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchReports = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await apiClient.get<InactiveReportView[]>('/api/reports/inactive')
      setReports(data)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load inactive reports')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchReports() }, [fetchReports])

  return { reports, loading, error, refetch: fetchReports }
}
