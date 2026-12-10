import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, radius, spacing } from '../../constants/theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
};

export default function AppInput({ label, error, style, ...inputProps }: Props) {
  return (
    <View style={styles.group}>
      <Text allowFontScaling style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        allowFontScaling
        placeholderTextColor={colors.textSecondary}
        style={[styles.input, error ? styles.inputError : null, style]}
      />
      {error ? <Text allowFontScaling style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginTop: spacing.lg },
  label: { color: colors.text, fontSize: 14, fontWeight: '600', marginBottom: spacing.sm },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: 14, color: colors.text, fontSize: 16 },
  inputError: { borderColor: colors.error },
  error: { color: colors.error, fontSize: 12, marginTop: 4 },
});
