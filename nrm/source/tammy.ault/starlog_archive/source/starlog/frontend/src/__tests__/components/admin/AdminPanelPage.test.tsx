import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

// Mock all tab components to isolate AdminPanelPage tests
vi.mock('../../../components/admin/ProjectsTab', () => ({
  ProjectsTab: () => <div data-testid="projects-tab">ProjectsTab</div>,
}));
vi.mock('../../../components/admin/TasksTab', () => ({
  TasksTab: () => <div data-testid="tasks-tab">TasksTab</div>,
}));
vi.mock('../../../components/admin/UsersTab', () => ({
  UsersTab: () => <div data-testid="users-tab">UsersTab</div>,
}));
vi.mock('../../../components/admin/ManagerAssignmentsTab', () => ({
  ManagerAssignmentsTab: () => <div data-testid="manager-assignments-tab">ManagerAssignmentsTab</div>,
}));
vi.mock('../../../components/admin/EmailSettingsTab', () => ({
  EmailSettingsTab: () => <div data-testid="email-settings-tab">EmailSettingsTab</div>,
}));
vi.mock('../../../components/admin/SystemSettingsTab', () => ({
  SystemSettingsTab: () => <div data-testid="system-settings-tab">SystemSettingsTab</div>,
}));

import { AdminPanelPage } from '../../../components/admin/AdminPanelPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminPanelPage />
    </MemoryRouter>,
  );
}

describe('AdminPanelPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the Administration heading', () => {
    renderPage();
    expect(screen.getByText('Administration')).toBeInTheDocument();
  });

  it('renders all 6 tabs', () => {
    renderPage();
    expect(screen.getByRole('tab', { name: /Projects/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Tasks/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Users/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Manager Assignments/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Email Settings/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /System Settings/i })).toBeInTheDocument();
  });

  it('defaults to the Projects tab', () => {
    renderPage();
    expect(screen.getByTestId('projects-tab')).toBeInTheDocument();
    expect(screen.queryByTestId('tasks-tab')).not.toBeInTheDocument();
    expect(screen.queryByTestId('users-tab')).not.toBeInTheDocument();
  });

  it('switches to Tasks tab when clicked', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: /Tasks/i }));
    expect(screen.getByTestId('tasks-tab')).toBeInTheDocument();
    expect(screen.queryByTestId('projects-tab')).not.toBeInTheDocument();
  });

  it('switches to Users tab when clicked', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: /Users/i }));
    expect(screen.getByTestId('users-tab')).toBeInTheDocument();
  });

  it('switches to Manager Assignments tab when clicked', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: /Manager Assignments/i }));
    expect(screen.getByTestId('manager-assignments-tab')).toBeInTheDocument();
  });

  it('switches to Email Settings tab when clicked', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: /Email Settings/i }));
    expect(screen.getByTestId('email-settings-tab')).toBeInTheDocument();
  });

  it('switches to System Settings tab when clicked', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: /System Settings/i }));
    expect(screen.getByTestId('system-settings-tab')).toBeInTheDocument();
  });
});
