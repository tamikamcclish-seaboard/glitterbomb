import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import axe from 'axe-core';
import App from '../../App';

describe('Accessibility — App', () => {
  it('should have no accessibility violations', async () => {
    const { container } = render(<App />);

    const results = await axe.run(container);

    if (results.violations.length > 0) {
      const violationMessages = results.violations
        .map((v) => {
          const nodes = v.nodes
            .map((n) => `    - ${n.html}\n      Fix: ${n.failureSummary}`)
            .join('\n');
          return `[${v.impact}] ${v.id}: ${v.description}\n  Help: ${v.helpUrl}\n  Elements:\n${nodes}`;
        })
        .join('\n\n');

      expect(results.violations, `Accessibility violations found:\n\n${violationMessages}`).toEqual([]);
    }

    expect(results.violations).toEqual([]);
  }, 30_000); // 30s timeout for axe-core under coverage instrumentation
});
