export const colors = {
  header: '#013A1C',
  onHeader: '#FFF6DF',
  primary: '#0B5529',
  primaryLight: '#DFF1C8',
  secondary: '#3B7A1E',
  background: '#FDF6E7',
  surface: '#FFFDF8',
  text: '#14211A',
  textSecondary: '#535E50',
  border: '#E4DBC8',
  gold: '#F2D98B',
  assistantBubble: '#EFE6FB',
  userBubble: '#D5F0B8',
  success: '#218653',
  warning: '#B87410',
  error: '#C93A3A',
  overlay: 'rgba(1, 40, 20, 0.5)',
} as const;

export type ColorName = keyof typeof colors;
