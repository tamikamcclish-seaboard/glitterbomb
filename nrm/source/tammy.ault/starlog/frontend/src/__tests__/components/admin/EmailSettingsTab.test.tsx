import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import type { EmailSettings } from '../../../types';

// Mock hooks
vi.mock('../../../api/hooks/useSettings', () => ({
  useEmailSettings: vi.fn(),
  useUpdateEmailSettings: vi.fn(),
}));

vi.mock('../../../components/shared/ToastNotification', () => ({
  useToast: () => ({ showToast: vi.fn() }),
  ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import {
  useEmailSettings,
  useUpdateEmailSettings,
} from '../../../api/hooks/useSettings';

const mockUseEmailSettings = vi.mocked(useEmailSettings);
const mockUseUpdateEmailSettings = vi.mocked(useUpdateEmailSettings);

import { EmailSettingsTab } from '../../../components/admin/EmailSettingsTab';

const mockEmailData: EmailSettings = {
  reminderEnabled: true,
  reminderSchedule: '0 0 18 * * 1',
  reminderDayOfWeek: 'Monday',
  reminderTime: '12:00 PM CST',
  resourceEmailTemplate: 'Hi {ResourceName}, please submit your hours.',
  managerEmailTemplate: 'Hi {ResourceName}, please follow up with your team.',
};

function setupMocks(overrides?: {
  isLoading?: boolean;
  data?: EmailSettings | null;
  error?: string | null;
}) {
  mockUseEmailSettings.mockReturnValue({
    data: overrides?.data ?? mockEmailData,
    isLoading: overrides?.isLoading ?? false,
    error: overrides?.error ?? null,
    refetch: vi.fn(),
  });

  mockUseUpdateEmailSettings.mockReturnValue({
    mutate: vi.fn().mockResolvedValue({}),
    isLoading: false,
    error: null,
  });
}

function renderTab() {
  return render(
    <MemoryRouter>
      <EmailSettingsTab />
    </MemoryRouter>,
  );
}

describe('EmailSettingsTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupMocks();
  });

  it('renders the configuration heading', () => {
    renderTab();
    expect(screen.getByText('Reminder Email Configuration')).toBeInTheDocument();
  });

  it('renders the email templates heading', () => {
    renderTab();
    expect(screen.getByText('Email Templates')).toBeInTheDocument();
  });

  it('renders enable/disable toggle', () => {
    renderTab();
    expect(screen.getByText('Enable Reminders')).toBeInTheDocument();
    // The Switch (checkbox role) should be checked
    const toggle = screen.getByRole('checkbox');
    expect(toggle).toBeChecked();
  });

  it('renders Resource Email Template editor', () => {
    renderTab();
    expect(screen.getByText('Resource Email Template')).toBeInTheDocument();
  });

  it('renders Manager Email Template editor', () => {
    renderTab();
    expect(screen.getByText('Manager Email Template')).toBeInTheDocument();
  });

  it('renders Save button', () => {
    renderTab();
    expect(screen.getByRole('button', { name: /Save Email Settings/i })).toBeInTheDocument();
  });

  it('renders Preview Email button', () => {
    renderTab();
    expect(screen.getByRole('button', { name: /Preview Email/i })).toBeInTheDocument();
  });

  it('shows loading spinner when loading', () => {
    setupMocks({ isLoading: true });
    renderTab();
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('shows error alert when load fails', () => {
    setupMocks({ error: 'Failed to load email settings' });
    renderTab();
    expect(screen.getByText('Failed to load email settings')).toBeInTheDocument();
  });

  it('renders schedule selectors', () => {
    renderTab();
    expect(screen.getByText('Schedule')).toBeInTheDocument();
    expect(screen.getByLabelText('Day')).toBeInTheDocument();
    expect(screen.getByLabelText('Time')).toBeInTheDocument();
  });
});
