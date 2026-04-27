import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiFetch } from './client';

beforeEach(() => {
  vi.mocked(global.fetch).mockReset();
});

describe('apiFetch', () => {
  it('returns parsed JSON on success', async () => {
    const mockData = { id: 1, name: 'Test' };
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    } as Response);

    const result = await apiFetch('/investments');
    expect(result).toEqual(mockData);
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/investments',
      expect.objectContaining({
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      })
    );
  });

  it('throws error with message from response body', async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: false,
      statusText: 'Not Found',
      json: async () => ({ error: 'Investment not found' }),
    } as unknown as Response);

    await expect(apiFetch('/investments/999')).rejects.toThrow('Investment not found');
  });

  it('throws error with statusText when response body parse fails', async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: false,
      statusText: 'Internal Server Error',
      json: async () => { throw new Error('parse fail'); },
    } as unknown as Response);

    await expect(apiFetch('/fail')).rejects.toThrow('Internal Server Error');
  });

  it('sets Content-Type to application/json', async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    } as Response);

    await apiFetch('/test');
    const callArgs = vi.mocked(global.fetch).mock.calls[0];
    const headers = (callArgs[1] as RequestInit).headers as Record<string, string>;
    expect(headers['Content-Type']).toBe('application/json');
  });
});
