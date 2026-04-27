import { renderHook, waitFor } from '@testing-library/react';
import { useDocuments } from '../hooks/useDocuments';

vi.mock('../services/documentService', () => ({
  getDocuments: vi.fn().mockResolvedValue([
    { id: 1, name: 'Doc A', documentType: 'Policy', currentStatus: 'Received', updatedAt: '2026-04-01T10:00:00Z' },
  ]),
}));

describe('useDocuments', () => {
  it('fetches documents and sets loading to false', async () => {
    const { result } = renderHook(() => useDocuments());
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.documents).toHaveLength(1);
    expect(result.current.documents[0].name).toBe('Doc A');
  });

  it('sets error on failure', async () => {
    const { getDocuments } = await import('../services/documentService');
    (getDocuments as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('fail'));
    const { result } = renderHook(() => useDocuments());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Failed to load documents.');
  });
});
