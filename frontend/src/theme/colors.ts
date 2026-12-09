export const colors = {
  primary: '#176B42',
  primaryLight: '#E8F4EC',
  secondary: '#238C5B',
  background: '#F5F8F2',
  surface: '#FFFFFF',
  text: '#1C3026',
  textSecondary: '#536459',
  border: '#DCE6DC',
  success: '#218653',
  warning: '#D18B19',
  error: '#D64545',
  overlay: 'rgba(28, 48, 38, 0.45)',
} as const;

export type ColorName = keyof typeof colors;
