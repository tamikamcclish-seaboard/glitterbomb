// Verifies: SPEC.md F8  — key input is masked after blur; autocomplete off
// Verifies: SPEC.md F9  — validate() called on submit; loading state shown
// Verifies: SPEC.md F10 — validation error displayed via ValidationStatusBadge
// Verifies: SPEC.md F14 — demo mode button calls enterDemoMode()

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ApiKeySetupCard } from '../components/ApiKeySetupCard';
import { useAuthStore } from '../store/authStore';

// ── mock the auth store ─────────────────────────────────────────────────────

const mockValidate = vi.fn();
const mockEnterDemoMode = vi.fn();
const mockClearError = vi.fn();

vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn(),
}));

const defaultMockStore = () => ({
  isValid: false,
  masked: null,
  isDemo: false,
  isLoading: false,
  error: null,
  source: null,
  validate: mockValidate,
  enterDemoMode: mockEnterDemoMode,
  clearError: mockClearError,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useAuthStore).mockReturnValue(defaultMockStore() as ReturnType<typeof useAuthStore>);
});

// ── helpers ─────────────────────────────────────────────────────────────────

function renderCard() {
  return render(<ApiKeySetupCard />);
}

// ── tests ────────────────────────────────────────────────────────────────────

describe('ApiKeySetupCard', () => {
  it('renders the key input and "Validate & Connect" button', () => {
    renderCard();
    expect(screen.getByPlaceholderText('sk-ant-admin…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Validate & Connect/i })).toBeInTheDocument();
  });

  it('"Remember this key" checkbox is checked by default', () => {
    renderCard();
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeChecked();
  });

  it('"Validate & Connect" button is disabled when input is empty', () => {
    renderCard();
    const button = screen.getByRole('button', { name: /Validate & Connect/i });
    expect(button).toBeDisabled();
  });

  it('"Validate & Connect" button is enabled after typing a key value', () => {
    renderCard();
    const input = screen.getByPlaceholderText('sk-ant-admin…');

    // Act — type into the input
    fireEvent.change(input, { target: { value: 'sk-ant-admin-testkey' } });

    // Assert
    const button = screen.getByRole('button', { name: /Validate & Connect/i });
    expect(button).toBeEnabled();
  });

  it('clicking "Use Demo Mode" calls enterDemoMode()', () => {
    renderCard();
    const demoButton = screen.getByRole('button', { name: /Use Demo Mode/i });
    fireEvent.click(demoButton);
    expect(mockEnterDemoMode).toHaveBeenCalledTimes(1);
  });

  it('shows "Validating…" text and button is disabled when isLoading = true', () => {
    // Arrange — override mock to return isLoading: true
    vi.mocked(useAuthStore).mockReturnValue({
      ...defaultMockStore(),
      isLoading: true,
    } as ReturnType<typeof useAuthStore>);

    renderCard();

    // Assert — button text changes and is disabled
    expect(screen.getByText('Validating…')).toBeInTheDocument();
    // The submit button wraps the text in a span; find button by it being the form submit
    const buttons = screen.getAllByRole('button');
    const submitButton = buttons.find(b => b.getAttribute('type') === 'submit');
    expect(submitButton).toBeDisabled();
  });

  it('renders ValidationStatusBadge with error message when error is set in store', () => {
    // Arrange
    vi.mocked(useAuthStore).mockReturnValue({
      ...defaultMockStore(),
      error: 'Invalid API key — please check and try again',
    } as ReturnType<typeof useAuthStore>);

    renderCard();

    // Assert — badge renders the error message
    expect(screen.getByText('Invalid API key — please check and try again')).toBeInTheDocument();
    // Assert — "error" icon text is shown (material-icons)
    expect(screen.getByText('error')).toBeInTheDocument();
  });

  it('form submit calls validate() with key value and rememberOnDevice state', async () => {
    // Arrange
    mockValidate.mockResolvedValueOnce(undefined);
    renderCard();

    const input = screen.getByPlaceholderText('sk-ant-admin…');
    fireEvent.change(input, { target: { value: 'sk-ant-admin-mykey' } });

    // Act — submit the form
    const form = input.closest('form')!;
    fireEvent.submit(form);

    // Assert
    await waitFor(() => {
      expect(mockValidate).toHaveBeenCalledWith('sk-ant-admin-mykey', true);
    });
  });

  it('form submit calls validate() with rememberOnDevice = false when checkbox is unchecked', async () => {
    // Arrange
    mockValidate.mockResolvedValueOnce(undefined);
    renderCard();

    const input = screen.getByPlaceholderText('sk-ant-admin…');
    const checkbox = screen.getByRole('checkbox');
    fireEvent.change(input, { target: { value: 'sk-ant-admin-mykey' } });
    fireEvent.click(checkbox); // uncheck it

    // Act
    const form = input.closest('form')!;
    fireEvent.submit(form);

    // Assert
    await waitFor(() => {
      expect(mockValidate).toHaveBeenCalledWith('sk-ant-admin-mykey', false);
    });
  });

  it('key input switches to type="password" on blur when value is non-empty', () => {
    renderCard();
    const input = screen.getByPlaceholderText('sk-ant-admin…');

    // Act — type a key then blur
    fireEvent.change(input, { target: { value: 'sk-ant-admin-testkey' } });
    fireEvent.blur(input);

    // Assert — ApiKeyInput sets type="password" on blur when value.length > 0
    expect(input).toHaveAttribute('type', 'password');
  });

  it('key input stays type="text" on blur when value is empty', () => {
    renderCard();
    const input = screen.getByPlaceholderText('sk-ant-admin…');

    // Act — blur without typing
    fireEvent.blur(input);

    // Assert — stays text since value is empty
    expect(input).toHaveAttribute('type', 'text');
  });

  it('key input has autocomplete="off"', () => {
    renderCard();
    const input = screen.getByPlaceholderText('sk-ant-admin…');
    expect(input).toHaveAttribute('autocomplete', 'off');
  });
});
