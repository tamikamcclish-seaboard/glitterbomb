import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Tooltip } from '../../../components/shared/Tooltip/Tooltip';

describe('Tooltip', () => {
  it('renders tooltip content', () => {
    render(
      <Tooltip text="Helpful information">
        <button>Hover me</button>
      </Tooltip>
    );

    expect(screen.getByRole('tooltip')).toHaveTextContent('Helpful information');
  });

  it('is accessible via role="tooltip"', () => {
    render(
      <Tooltip text="Helpful information">
        <button>Hover me</button>
      </Tooltip>
    );

    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('wrapper has aria-describedby pointing to the tooltip', () => {
    const { container } = render(
      <Tooltip text="Helpful information">
        <button>Hover me</button>
      </Tooltip>
    );

    const wrapper = container.firstElementChild!;
    const tooltipId = wrapper.getAttribute('aria-describedby');
    expect(tooltipId).toBeTruthy();
    expect(screen.getByRole('tooltip').id).toBe(tooltipId);
  });
});
