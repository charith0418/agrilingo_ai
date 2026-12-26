import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '@/context/ThemeContext';
import type { FieldBoundaryMapProps } from '@/utils/fieldBoundary';

// Web fallback: do not import the native map module into a web bundle.
export default function FieldBoundaryMap({ unavailableLabel }: FieldBoundaryMapProps) {
  const { colors: C } = useAppTheme();
  return (
    <View style={[s.box, { backgroundColor: C.surface, borderColor: C.border }]}>
      <Ionicons name="map-outline" color={C.primary} size={32} />
      <Text style={[s.text, { color: C.textSecondary }]}>{unavailableLabel}</Text>
    </View>
  );
}
const s = StyleSheet.create({
  box: { minHeight: 120, borderWidth: 1, borderRadius: 16, padding: 16, alignItems: 'center', justifyContent: 'center', gap: 10 },
  text: { fontSize: 14, lineHeight: 21, textAlign: 'center' },
});
