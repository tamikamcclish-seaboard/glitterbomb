import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useDashboardData } from '../../hooks/useDashboardData';
import apiClient from '../../services/apiClient';
import type { Incident, Problem } from '../../types/dashboard';

vi.mock('../../services/apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockGet = vi.mocked(apiClient.get);

const sampleIncident: Incident = {
  ticketId: 'INC-001',
  title: 'Server outage',
  description: 'Production server is down',
  status: 'Open',
  owner: 'John Doe',
  priority: 'High',
  createdDate: '2026-04-01T10:00:00Z',
  lastUpdated: '2026-04-01T12:00:00Z',
};

const sampleProblem: Problem = {
  ticketId: 'PRB-001',
  title: 'Recurring memory leak',
  description: 'App memory grows over time',
  status: 'Investigating',
  owner: 'Jane Smith',
  createdDate: '2026-03-20T08:00:00Z',
  lastUpdated: '2026-04-01T14:00:00Z',
};

describe('useDashboardData', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return loading state while fetching', () => {
    // Arrange — make get never resolve so loading stays true
    mockGet.mockReturnValue(new Promise(() => {}));

    // Act
    const { result } = renderHook(() => useDashboardData());

    // Assert
    expect(result.current.loading).toBe(true);
    expect(result.current.incidents).toEqual([]);
    expect(result.current.problems).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('should return incidents and problems arrays on success', async () => {
    // Arrange
    mockGet.mockResolvedValueOnce({
      data: {
        incidents: [sampleIncident],
        problems: [sampleProblem],
      },
    });

    // Act
    const { result } = renderHook(() => useDashboardData());

    // Assert
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.incidents).toEqual([sampleIncident]);
    expect(result.current.problems).toEqual([sampleProblem]);
    expect(result.current.error).toBeNull();
  });

  it('should return error state on API failure', async () => {
    // Arrange
    mockGet.mockRejectedValueOnce(new Error('Network error'));

    // Act
    const { result } = renderHook(() => useDashboardData());

    // Assert
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.error).toBe(
      'Unable to load dashboard data. Displaying last cached snapshot.',
    );
    expect(result.current.incidents).toEqual([]);
    expect(result.current.problems).toEqual([]);
  });

  it('should trigger another data load when refetch is called', async () => {
    // Arrange — first call returns initial data, second returns updated data
    mockGet
      .mockResolvedValueOnce({
        data: { incidents: [sampleIncident], problems: [] },
      })
      .mockResolvedValueOnce({
        data: { incidents: [sampleIncident, sampleIncident], problems: [sampleProblem] },
      });

    const { result } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.incidents).toHaveLength(1);

    // Act
    result.current.refetch();

    // Assert
    await waitFor(() => {
      expect(result.current.incidents).toHaveLength(2);
    });
    expect(result.current.problems).toHaveLength(1);
    expect(mockGet).toHaveBeenCalledTimes(2);
  });

  it('should return data matching the Incident/Problem contract shape', async () => {
    // Arrange
    mockGet.mockResolvedValueOnce({
      data: {
        incidents: [sampleIncident],
        problems: [sampleProblem],
      },
    });

    // Act
    const { result } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Assert — verify Incident contract fields
    const incident = result.current.incidents[0];
    expect(incident).toHaveProperty('ticketId');
    expect(incident).toHaveProperty('title');
    expect(incident).toHaveProperty('description');
    expect(incident).toHaveProperty('status');
    expect(incident).toHaveProperty('owner');
    expect(incident).toHaveProperty('priority');
    expect(incident).toHaveProperty('createdDate');
    expect(incident).toHaveProperty('lastUpdated');

    // Assert — verify Problem contract fields
    const problem = result.current.problems[0];
    expect(problem).toHaveProperty('ticketId');
    expect(problem).toHaveProperty('title');
    expect(problem).toHaveProperty('description');
    expect(problem).toHaveProperty('status');
    expect(problem).toHaveProperty('owner');
    expect(problem).toHaveProperty('createdDate');
    expect(problem).toHaveProperty('lastUpdated');
  });
});
