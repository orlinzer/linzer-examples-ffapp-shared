import { describe, expect, it } from 'vitest';
import { contrastRatio, darkRnTheme, lightRnTheme, semantic } from '../index';

describe('@ffapp/tokens WCAG 2.1 AA contrast check', () => {
  it.each(['light', 'dark'] as const)(
    'meets >= 4.5:1 body text contrast and >= 3:1 status/accent contrast in %s theme',
    (mode) => {
      const t = semantic[mode];
      expect(contrastRatio(t.textPrimary, t.bgCanvas)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.textPrimary, t.bgSurface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.textMuted, t.bgCanvas)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.textMuted, t.bgSurface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.accentText, t.accentPrimary)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.statusSuccess, t.bgSurface)).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(t.statusWarn, t.bgSurface)).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(t.statusDanger, t.bgSurface)).toBeGreaterThanOrEqual(3.0);
    },
  );

  it('exports typed light and dark React Native theme objects', () => {
    expect(lightRnTheme.mode).toBe('light');
    expect(darkRnTheme.mode).toBe('dark');
    expect(lightRnTheme.space['4']).toBe(16);
  });
});
