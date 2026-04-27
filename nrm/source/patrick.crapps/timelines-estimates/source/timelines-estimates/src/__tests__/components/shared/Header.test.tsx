import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Header } from '../../../components/shared/Header/Header';

describe('Header', () => {
  const defaultProps = {
    onReset: vi.fn(),
    onLoadExample: vi.fn(),
    onCopy: vi.fn(),
    onExport: vi.fn(),
  };

  it('renders app title', () => {
    render(<Header {...defaultProps} />);

    expect(screen.getByText('TimeLines-Estimates')).toBeInTheDocument();
  });

  it('Reset button calls onReset', () => {
    const onReset = vi.fn();
    render(<Header {...defaultProps} onReset={onReset} />);

    fireEvent.click(screen.getByText('Reset'));
    expect(onReset).toHaveBeenCalledOnce();
  });

  it('Load Example button calls onLoadExample', () => {
    const onLoadExample = vi.fn();
    render(<Header {...defaultProps} onLoadExample={onLoadExample} />);

    fireEvent.click(screen.getByText('Load Example'));
    expect(onLoadExample).toHaveBeenCalledOnce();
  });
});
