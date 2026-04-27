import { formatDisplayName } from './formatDisplayName';

describe('formatDisplayName', () => {
  it('formats first.last@seaboardfoods.com → First Last', () => {
    expect(formatDisplayName('first.last@seaboardfoods.com')).toBe('First Last');
  });
  it('formats john.doe@anycompany.org → John Doe', () => {
    expect(formatDisplayName('john.doe@anycompany.org')).toBe('John Doe');
  });
  it('formats alice@domain.com (no dot) → Alice', () => {
    expect(formatDisplayName('alice@domain.com')).toBe('Alice');
  });
  it('returns non-email strings as-is', () => {
    expect(formatDisplayName('Already Formatted')).toBe('Already Formatted');
  });
  it('returns empty string as-is', () => {
    expect(formatDisplayName('')).toBe('');
  });
  it('handles uppercase email', () => {
    expect(formatDisplayName('FIRST.LAST@DOMAIN.COM')).toBe('First Last');
  });
});
