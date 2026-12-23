import { Text, TextProps, TextStyle } from 'react-native';
import { colors, typography } from '../../constants/theme';

type Variant = 'screenTitle' | 'sectionTitle' | 'body' | 'small' | 'caption' | 'button';
type Props = TextProps & { variant?: Variant; color?: string };

export default function AppText({ variant = 'body', color = colors.text, style, ...props }: Props) {
  return <Text {...props} allowFontScaling style={[typography[variant] as TextStyle, { color }, style]} />;
}
