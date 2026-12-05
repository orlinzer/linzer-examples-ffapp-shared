import primitives from '../tokens/primitives.json';
import semantic from '../tokens/semantic.json';

export type ThemeMode = 'light' | 'dark';
export type SemanticTokens = typeof semantic.light;

export interface RnTheme {
  mode: ThemeMode;
  colors: SemanticTokens;
  space: typeof primitives.space;
  radius: typeof primitives.radius;
  typography: {
    fontFamilySans: string;
    fontFamilyMono: string;
    sizes: {
      xs: number;
      sm: number;
      md: number;
      lg: number;
      xl: number;
    };
  };
}

const typography: RnTheme['typography'] = {
  fontFamilySans: 'System',
  fontFamilyMono: 'monospace',
  sizes: { xs: 12, sm: 14, md: 16, lg: 20, xl: 28 },
};

export const lightRnTheme: RnTheme = {
  mode: 'light',
  colors: semantic.light,
  space: primitives.space,
  radius: primitives.radius,
  typography,
};

export const darkRnTheme: RnTheme = {
  mode: 'dark',
  colors: semantic.dark,
  space: primitives.space,
  radius: primitives.radius,
  typography,
};

export function getRnTheme(mode: ThemeMode): RnTheme {
  return mode === 'dark' ? darkRnTheme : lightRnTheme;
}
