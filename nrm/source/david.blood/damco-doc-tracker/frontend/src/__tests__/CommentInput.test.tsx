import { render, screen, fireEvent } from '@testing-library/react';
import CommentInput from '../components/CommentInput';

describe('CommentInput', () => {
  it('renders a textarea and Post button', () => {
    render(<CommentInput onSubmit={vi.fn()} />);
    expect(screen.getByPlaceholderText('Add a comment…')).toBeInTheDocument();
    expect(screen.getByText('Post')).toBeInTheDocument();
  });

  it('Post button is disabled when textarea is empty', () => {
    render(<CommentInput onSubmit={vi.fn()} />);
    expect(screen.getByText('Post')).toBeDisabled();
  });

  it('Post button enables when text is entered', () => {
    render(<CommentInput onSubmit={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText('Add a comment…'), {
      target: { value: 'Hello world' },
    });
    expect(screen.getByText('Post')).not.toBeDisabled();
  });

  it('calls onSubmit with trimmed text and clears textarea', () => {
    const onSubmit = vi.fn();
    render(<CommentInput onSubmit={onSubmit} />);
    const textarea = screen.getByPlaceholderText('Add a comment…');
    fireEvent.change(textarea, { target: { value: '  My comment  ' } });
    fireEvent.click(screen.getByText('Post'));
    expect(onSubmit).toHaveBeenCalledWith('My comment');
    expect(textarea).toHaveValue('');
  });

  it('does not submit empty/whitespace text', () => {
    const onSubmit = vi.fn();
    render(<CommentInput onSubmit={onSubmit} />);
    fireEvent.change(screen.getByPlaceholderText('Add a comment…'), {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByText('Post'));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
