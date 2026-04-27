import { renderHook, waitFor } from '@testing-library/react';
import { useReportMetrics } from '../hooks/useReportMetrics';

vi.mock('../services/reportService', () => ({
  getReportMetrics: vi.fn().mockResolvedValue({
    avgResponseTimeDays: 3.2,
    totalDocuments: 12,
    agingDocumentCount: 3,
    statusBreakdown: [{ status: 'Received', count: 5 }],
    agingDocuments: [],
  }),
}));

describe('useReportMetrics', () => {
  it('fetches metrics and sets loading to false', async () => {
    const { result } = renderHook(() => useReportMetrics());
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.metrics?.totalDocuments).toBe(12);
    expect(result.current.metrics?.avgResponseTimeDays).toBe(3.2);
  });

  it('sets error on failure', async () => {
    const { getReportMetrics } = await import('../services/reportService');
    (getReportMetrics as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('fail'));
    const { result } = renderHook(() => useReportMetrics());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Failed to load report metrics.');
  });
});
