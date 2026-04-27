import { render, screen, fireEvent } from '@testing-library/react';
import ModalDialog from '../components/ModalDialog';

describe('ModalDialog', () => {
  it('renders title and children when open', () => {
    render(
      <ModalDialog open={true} title="Test Modal" onClose={vi.fn()}>
        <p>Modal content</p>
      </ModalDialog>
    );
    expect(screen.getByText('Test Modal')).toBeInTheDocument();
    expect(screen.getByText('Modal content')).toBeInTheDocument();
  });

  it('does not render content when closed', () => {
    render(
      <ModalDialog open={false} title="Test Modal" onClose={vi.fn()}>
        <p>Modal content</p>
      </ModalDialog>
    );
    expect(screen.queryByText('Modal content')).not.toBeInTheDocument();
  });

  it('has aria-modal attribute', () => {
    render(
      <ModalDialog open={true} title="Test Modal" onClose={vi.fn()}>
        <p>Content</p>
      </ModalDialog>
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn();
    render(
      <ModalDialog open={true} title="Test Modal" onClose={onClose}>
        <p>Content</p>
      </ModalDialog>
    );
    fireEvent.click(screen.getByLabelText('Close'));
    expect(onClose).toHaveBeenCalled();
  });

  it('calls onClose when Escape is pressed', () => {
    const onClose = vi.fn();
    render(
      <ModalDialog open={true} title="Test Modal" onClose={onClose}>
        <p>Content</p>
      </ModalDialog>
    );
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('renders actions when provided', () => {
    render(
      <ModalDialog open={true} title="Test" onClose={vi.fn()} actions={<button>Save</button>}>
        <p>Content</p>
      </ModalDialog>
    );
    expect(screen.getByText('Save')).toBeInTheDocument();
  });
});
