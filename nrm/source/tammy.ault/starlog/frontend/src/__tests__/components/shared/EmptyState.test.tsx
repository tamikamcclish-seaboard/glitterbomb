import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { EmptyState } from '../../../components/shared/EmptyState';
import EventNoteIcon from '@mui/icons-material/EventNote';

describe('EmptyState', () => {
  it('renders icon, title, and description', () => {
    render(
      <EmptyState
        icon={<EventNoteIcon data-testid="empty-icon" />}
        title="No Data"
        description="There is nothing to show here."
      />,
    );

    expect(screen.getByTestId('empty-icon')).toBeInTheDocument();
    expect(screen.getByText('No Data')).toBeInTheDocument();
    expect(screen.getByText('There is nothing to show here.')).toBeInTheDocument();
  });

  it('shows action button when action is provided', () => {
    const handleClick = vi.fn();
    render(
      <EmptyState
        icon={<EventNoteIcon />}
        title="No Entries"
        description="Start logging your hours."
        action={{ label: 'Enter Time', onClick: handleClick }}
      />,
    );

    const button = screen.getByRole('button', { name: 'Enter Time' });
    expect(button).toBeInTheDocument();

    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledOnce();
  });

  it('does not show action button when action is not provided', () => {
    render(
      <EmptyState
        icon={<EventNoteIcon />}
        title="No Data"
        description="Nothing here."
      />,
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
