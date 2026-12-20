/**
 * JpTool 的共享视觉令牌。
 * 页面只引用这里的颜色、间距和字号，避免每个页面各自定义一套视觉规则。
 */
export const colors = {
  canvas: '#F7F8F4',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF1EC',
  ink: '#13231D',
  muted: '#6D7B74',
  border: '#DCE4DC',
  accent: '#147D68',
  accentSoft: '#DDF1EA',
  warning: '#C26A22',
  warningSoft: '#FFF0DF',
  success: '#2C8B62',
  danger: '#B54A45',
  map: '#DDE8E0',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const typography = {
  caption: 12,
  label: 13,
  body: 16,
  subheading: 18,
  heading: 24,
  display: 32,
} as const;

export const theme = { colors, spacing, radii, typography } as const;
export type Theme = typeof theme;
