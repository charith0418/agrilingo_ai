import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTranslation } from '@/context/LanguageContext';
import { colors, spacing } from '@/theme';

import { AppText } from './AppText';

interface FieldLabelProps {
  label: string;
  required?: boolean;
}

export const FieldLabel = memo(function FieldLabel({ label, required = false }: FieldLabelProps) {
  const { t } = useTranslation();
  return (
    <AppText
      variant="small"
      color={colors.text}
      accessibilityLabel={required ? `${label}, ${t('common.required')}` : label}>
      {label}
      {required ? (
        <AppText variant="small" color={colors.error}>
          {' *'}
        </AppText>
      ) : null}
    </AppText>
  );
});

export const FieldError = memo(function FieldError({ message }: { message: string }) {
  return (
    <View style={styles.errorRow} accessibilityLiveRegion="polite">
      <Ionicons name="alert-circle" size={16} color={colors.error} />
      <AppText variant="caption" color={colors.error} style={styles.errorText}>
        {message}
      </AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  errorRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  errorText: { flex: 1 },
});
