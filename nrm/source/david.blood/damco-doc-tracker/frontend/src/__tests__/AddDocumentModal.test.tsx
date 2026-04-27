import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material';
import AddDocumentModal from '../components/AddDocumentModal';

const theme = createTheme();

function renderModal(overrides = {}) {
  const props = { open: true, onClose: vi.fn(), onCreated: vi.fn(), ...overrides };
  return {
    ...render(
      <ThemeProvider theme={theme}>
        <AddDocumentModal {...props} />
      </ThemeProvider>
    ),
    props,
  };
}

describe('AddDocumentModal', () => {
  it('renders the form fields', () => {
    renderModal();
    expect(screen.getByLabelText(/Document Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Document Type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Date Received/i)).toBeInTheDocument();
  });

  it('disables Save button when required fields are empty', () => {
    renderModal();
    const saveButton = screen.getByRole('button', { name: /save document/i });
    expect(saveButton).toBeDisabled();
  });

  it('calls onClose when Cancel is clicked', () => {
    const { props } = renderModal();
    fireEvent.click(screen.getByText('Cancel'));
    expect(props.onClose).toHaveBeenCalled();
  });
});
