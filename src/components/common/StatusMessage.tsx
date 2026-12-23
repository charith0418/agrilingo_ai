import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../../constants/theme';

type Props = { message: string; type?: 'info' | 'success' | 'warning' | 'error' };
export default function StatusMessage({ message, type = 'info' }: Props) {
  const color = type === 'success' ? colors.success : type === 'warning' ? colors.warning : type === 'error' ? colors.error : colors.primary;
  return (
    <View style={[styles.box, { borderColor: color, backgroundColor: colors.primaryLight }]}>
      <MaterialCommunityIcons name="information-outline" size={20} color={color} />
      <Text allowFontScaling style={[styles.text, { color }]}>{message}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  text: { flex: 1, fontSize: 14, lineHeight: 20 },
});
