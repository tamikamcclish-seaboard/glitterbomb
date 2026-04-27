// Verifies: SPEC.md F10 — Key MUST NEVER appear in logs or error messages
// Verifies: PLAN.md §2.5 — sanitize() redacts sk-ant-admin patterns before logging

import { describe, it, expect } from 'vitest';
import { sanitize } from '../middleware/sanitize.js';

describe('sanitize()', () => {
  it('redacts sk-ant-admin pattern', () => {
    // Arrange
    const input = 'key is sk-ant-admin01AbcXyz123';
    // Act
    const result = sanitize(input);
    // Assert
    expect(result).toBe('key is [REDACTED]');
    expect(result).not.toContain('sk-ant-admin');
  });

  it('handles multiple occurrences in one string', () => {
    // Arrange
    const input = 'first: sk-ant-admin01AbcXyz second: sk-ant-admin02DefGhi';
    // Act
    const result = sanitize(input);
    // Assert
    expect(result).toBe('first: [REDACTED] second: [REDACTED]');
  });

  it('is case-insensitive — SK-ANT-ADMIN also redacted', () => {
    // Arrange
    const input = 'SK-ANT-ADMIN01AbcXyz123';
    // Act
    const result = sanitize(input);
    // Assert
    expect(result).toBe('[REDACTED]');
  });

  it('leaves unrelated strings unchanged', () => {
    // Arrange
    const input = 'hello world, this is a completely normal log message';
    // Act & Assert
    expect(sanitize(input)).toBe(input);
  });

  it('handles empty string', () => {
    expect(sanitize('')).toBe('');
  });
});
