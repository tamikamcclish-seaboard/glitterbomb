import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { SystemSettings } from '../../../types';

// Mock hooks
vi.mock('../../../api/hooks/useSettings', () => ({
  useSystemSettings: vi.fn(),
  useUpdateSystemSettings: vi.fn(),
}));

vi.mock('../../../components/shared/ToastNotification', () => ({
  useToast: () => ({ showToast: vi.fn() }),
  ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import {
  useSystemSettings,
  useUpdateSystemSettings,
} from '../../../api/hooks/useSettings';

const mockUseSystemSettings = vi.mocked(useSystemSettings);
const mockUseUpdateSystemSettings = vi.mocked(useUpdateSystemSettings);

import { SystemSettingsTab } from '../../../components/admin/SystemSettingsTab';

const mockSystemData: SystemSettings = {
  standardWorkWeekHours: 40,
  overThresholdHours: 45,
  dataRetentionMonths: 36,
};

function setupMocks(overrides?: {
  isLoading?: boolean;
  data?: SystemSettings | null;
  error?: string | null;
}) {
  mockUseSystemSettings.mockReturnValue({
    data: overrides?.data ?? mockSystemData,
    isLoading: overrides?.isLoading ?? false,
    error: overrides?.error ?? null,
    refetch: vi.fn(),
  });

  mockUseUpdateSystemSettings.mockReturnValue({
    mutate: vi.fn().mockResolvedValue({}),
    isLoading: false,
    error: null,
  });
}

describe('SystemSettingsTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupMocks();
  });

  it('renders the System Configuration heading', () => {
    render(<SystemSettingsTab />);
    expect(screen.getByText('System Configuration')).toBeInTheDocument();
  });

  it('renders Standard Work Week Hours input', () => {
    render(<SystemSettingsTab />);
    expect(screen.getByText('Standard Work Week Hours')).toBeInTheDocument();
    const input = screen.getByDisplayValue('40');
    expect(input).toBeInTheDocument();
  });

  it('renders Overtime Warning Threshold input', () => {
    render(<SystemSettingsTab />);
    expect(screen.getByText('Overtime Warning Threshold')).toBeInTheDocument();
    const input = screen.getByDisplayValue('45');
    expect(input).toBeInTheDocument();
  });

  it('renders Data Retention Period input', () => {
    render(<SystemSettingsTab />);
    expect(screen.getByText('Data Retention Period (months)')).toBeInTheDocument();
    const input = screen.getByDisplayValue('36');
    expect(input).toBeInTheDocument();
  });

  it('renders Save Settings button', () => {
    render(<SystemSettingsTab />);
    expect(screen.getByRole('button', { name: /Save Settings/i })).toBeInTheDocument();
  });

  it('shows loading spinner when loading', () => {
    setupMocks({ isLoading: true });
    render(<SystemSettingsTab />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('shows error alert when load fails', () => {
    setupMocks({ error: 'Failed to load system settings' });
    render(<SystemSettingsTab />);
    expect(screen.getByText('Failed to load system settings')).toBeInTheDocument();
  });

  it('renders with default values when no data loaded yet', () => {
    setupMocks({ data: null });
    render(<SystemSettingsTab />);
    // Defaults from component state
    expect(screen.getByDisplayValue('40')).toBeInTheDocument();
    expect(screen.getByDisplayValue('45')).toBeInTheDocument();
    expect(screen.getByDisplayValue('36')).toBeInTheDocument();
  });
});
