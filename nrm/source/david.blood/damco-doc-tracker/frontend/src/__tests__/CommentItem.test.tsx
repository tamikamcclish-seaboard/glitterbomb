import { render, screen } from '@testing-library/react';
import CommentItem from '../components/CommentItem';

describe('CommentItem', () => {
  const comment = {
    id: 1,
    body: 'This needs further review.',
    authorName: 'Jane Doe',
    authorEmail: 'jane@example.com',
    createdAt: '2026-04-03T16:45:00Z',
  };

  it('renders the author name', () => {
    render(<CommentItem comment={comment} />);
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
  });

  it('renders the comment body', () => {
    render(<CommentItem comment={comment} />);
    expect(screen.getByText('This needs further review.')).toBeInTheDocument();
  });

  it('renders the timestamp', () => {
    render(<CommentItem comment={comment} />);
    expect(screen.getByText(/Apr 3, 2026/)).toBeInTheDocument();
  });

  it('renders author initials as avatar', () => {
    render(<CommentItem comment={comment} />);
    expect(screen.getByText('JD')).toBeInTheDocument();
  });
});
