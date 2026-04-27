import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CollapsibleSection } from '../../../components/shared/CollapsibleSection/CollapsibleSection';

describe('CollapsibleSection', () => {
  const defaultProps = {
    title: 'Test Section',
    icon: '📦',
    isOpen: false,
    onToggle: vi.fn(),
  };

  it('renders title and icon', () => {
    render(
      <CollapsibleSection {...defaultProps}>
        <p>Body content</p>
      </CollapsibleSection>
    );

    expect(screen.getByText('Test Section')).toBeInTheDocument();
    expect(screen.getByText('📦')).toBeInTheDocument();
  });

  it('body content is in DOM when closed', () => {
    render(
      <CollapsibleSection {...defaultProps} isOpen={false}>
        <p>Body content</p>
      </CollapsibleSection>
    );

    expect(screen.getByText('Body content')).toBeInTheDocument();
  });

  it('clicking header calls onToggle', () => {
    const onToggle = vi.fn();
    render(
      <CollapsibleSection {...defaultProps} onToggle={onToggle}>
        <p>Body content</p>
      </CollapsibleSection>
    );

    fireEvent.click(screen.getByRole('button'));
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('aria-expanded is false when isOpen=false', () => {
    render(
      <CollapsibleSection {...defaultProps} isOpen={false}>
        <p>Body content</p>
      </CollapsibleSection>
    );

    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  });

  it('aria-expanded is true when isOpen=true', () => {
    render(
      <CollapsibleSection {...defaultProps} isOpen={true}>
        <p>Body content</p>
      </CollapsibleSection>
    );

    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  });
});
