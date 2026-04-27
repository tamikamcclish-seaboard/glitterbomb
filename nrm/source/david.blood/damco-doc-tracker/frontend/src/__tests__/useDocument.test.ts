import { renderHook, waitFor } from '@testing-library/react';
import { useDocument } from '../hooks/useDocument';

vi.mock('../services/documentService', () => ({
  getDocument: vi.fn().mockResolvedValue({
    id: 1, name: 'Doc A', documentType: 'Policy', dateReceived: '2026-04-01',
    notes: null, currentStatus: 'Received', createdAt: '2026-04-01T10:00:00Z',
    createdBy: 'alice@test.com', updatedAt: '2026-04-01T10:00:00Z',
    statusHistory: [], comments: [],
  }),
}));

describe('useDocument', () => {
  it('fetches document detail and sets loading to false', async () => {
    const { result } = renderHook(() => useDocument(1));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.document?.name).toBe('Doc A');
  });

  it('sets error on failure', async () => {
    const { getDocument } = await import('../services/documentService');
    (getDocument as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('fail'));
    const { result } = renderHook(() => useDocument(99));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Failed to load document.');
  });
});
