import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import ConfigurationPage from '../../pages/ConfigurationPage';

vi.mock('../../api/configApi', () => ({
  configApi: {
    getRules: vi.fn(),
    getSettings: vi.fn(),
    integrationStatus: vi.fn(),
    updateRule: vi.fn(),
    updateSettings: vi.fn(),
  },
}));

import { configApi } from '../../api/configApi';

const mockRules = [
  { id: 1, eventType: 'Birthday', isEnabled: true, emailTemplateSubject: 'Happy Birthday!', emailTemplateBody: 'body', cardTemplateMessage: 'msg', managerNotifyDaysBefore: 7 },
  { id: 2, eventType: 'MilestoneAnniversary', isEnabled: true, emailTemplateSubject: 'Congrats!', emailTemplateBody: 'body', cardTemplateMessage: 'msg', managerNotifyDaysBefore: 14 },
];

const mockSettings = [
  { id: 1, key: 'SmtpEnabled', value: 'true', description: 'Enable email delivery' },
  { id: 2, key: 'DefaultGiftCardAmount', value: '250', description: 'Default gift card amount' },
];

const mockIntegration = {
  adpSync: { status: 'Healthy', lastRunTime: '2026-04-10T02:00:00Z', recordsProcessed: 450, errorCountLast24H: 0, lastError: null },
  emailDelivery: { status: 'Healthy', lastRunTime: '2026-04-10T06:00:00Z', recordsProcessed: 12, errorCountLast24H: 0, lastError: null },
  payrollExport: { status: 'Warning', lastRunTime: '2026-04-03T08:00:00Z', recordsProcessed: 25, errorCountLast24H: 1, lastError: 'Timeout' },
  managerNotifications: { status: 'Healthy', lastRunTime: '2026-04-09T07:00:00Z', recordsProcessed: 8, errorCountLast24H: 0, lastError: null },
};

describe('ConfigurationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.mocked(configApi.getRules).mockReturnValue(new Promise(() => {}));
    vi.mocked(configApi.getSettings).mockReturnValue(new Promise(() => {}));
    vi.mocked(configApi.integrationStatus).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<ConfigurationPage />);
    expect(screen.getByRole('progressbar')).toBeDefined();
  });

  it('renders configuration page with rules tab', async () => {
    vi.mocked(configApi.getRules).mockResolvedValue({ data: mockRules } as any);
    vi.mocked(configApi.getSettings).mockResolvedValue({ data: mockSettings } as any);
    vi.mocked(configApi.integrationStatus).mockResolvedValue({ data: mockIntegration } as any);

    renderWithProviders(<ConfigurationPage />);

    await waitFor(() => {
      expect(screen.getByText('Configuration')).toBeDefined();
    });

    expect(screen.getByText('Recognition Rules')).toBeDefined();
    expect(screen.getByText('System Settings')).toBeDefined();
    expect(screen.getByText('Integrations')).toBeDefined();
    expect(screen.getByText('Birthday')).toBeDefined();
    expect(screen.getByText('MilestoneAnniversary')).toBeDefined();
  });

  it('shows error when API fails', async () => {
    vi.mocked(configApi.getRules).mockRejectedValue(new Error('fail'));
    vi.mocked(configApi.getSettings).mockRejectedValue(new Error('fail'));
    vi.mocked(configApi.integrationStatus).mockRejectedValue(new Error('fail'));

    renderWithProviders(<ConfigurationPage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load configuration')).toBeDefined();
    });
  });
});
