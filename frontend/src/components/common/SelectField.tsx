import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { FieldError, FieldLabel } from './FieldLabel';
import type { IconName } from './icons';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface SelectFieldProps<T extends string> {
  label?: string;
  required?: boolean;
  placeholder?: string;
  value: T | '';
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  error?: string;
  icon?: IconName;
  testID?: string;
}

export function SelectField<T extends string>({
  label,
  required = false,
  placeholder,
  value,
  options,
  onChange,
  error,
  icon,
  testID,
}: SelectFieldProps<T>) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View style={styles.container}>
      {label ? <FieldLabel label={label} required={required} /> : null}
      <Pressable
        testID={testID}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: selected?.label ?? placeholder }}
        style={({ pressed }) => [
          styles.field,
          { borderColor: error ? colors.error : colors.border, borderWidth: error ? 2 : 1 },
          pressed && styles.fieldPressed,
        ]}>
        {icon ? <Ionicons name={icon} size={20} color={colors.secondary} /> : null}
        <AppText style={styles.value} numberOfLines={2} color={selected ? colors.text : colors.textSecondary}>
          {selected?.label ?? placeholder ?? t('common.selectOption')}
        </AppText>
        <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
      </Pressable>
      {error ? <FieldError message={error} /> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel={t('common.close')}>
          <SafeAreaView style={styles.sheetWrapper} edges={['bottom']}>
            <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
              <View style={styles.sheetHeader}>
                <AppText variant="heading" style={styles.flex}>
                  {label ?? t('common.selectOption')}
                </AppText>
                <Pressable
                  onPress={() => setOpen(false)}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.close')}
                  style={styles.closeButton}>
                  <Ionicons name="close" size={24} color={colors.textSecondary} />
                </Pressable>
              </View>
              <FlatList
                data={options}
                keyExtractor={(item) => item.value}
                renderItem={({ item }) => {
                  const isSelected = item.value === value;
                  return (
                    <Pressable
                      onPress={() => {
                        onChange(item.value);
                        setOpen(false);
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      style={({ pressed }) => [
                        styles.option,
                        isSelected && styles.optionSelected,
                        pressed && styles.optionPressed,
                      ]}>
                      <AppText
                        style={styles.flex}
                        variant={isSelected ? 'bodyStrong' : 'body'}
                        color={isSelected ? colors.primary : colors.text}>
                        {item.label}
                      </AppText>
                      {isSelected ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
                    </Pressable>
                  );
                }}
              />
            </Pressable>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: layout.controlHeight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  fieldPressed: { backgroundColor: colors.primaryLight },
  value: { flex: 1 },
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheetWrapper: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center', maxHeight: '75%' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingBottom: spacing.lg,
    flexShrink: 1,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  closeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: layout.controlHeight,
  },
  optionSelected: { backgroundColor: colors.primaryLight },
  optionPressed: { backgroundColor: colors.background },
});
