import { describe, it, expect } from 'vitest';
import theme from './theme';

describe('theme', () => {
  it('has #02519B as primary color', () => {
    expect(theme.palette.primary.main).toBe('#02519B');
  });

  it('has #F0682E as secondary/accent color', () => {
    expect(theme.palette.secondary.main).toBe('#F0682E');
  });

  it('includes Lato in the font family', () => {
    expect(theme.typography.fontFamily).toContain('Lato');
  });

  it('has #F5F5F5 as the default background', () => {
    expect(theme.palette.background.default).toBe('#F5F5F5');
  });

  it('has border radius of 8', () => {
    expect(theme.shape.borderRadius).toBe(8);
  });
});
