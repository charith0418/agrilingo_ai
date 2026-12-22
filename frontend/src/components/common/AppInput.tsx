import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing, typography } from '@/theme';

import { AppText } from './AppText';
import { FieldError, FieldLabel } from './FieldLabel';
import type { IconName } from './icons';

export interface AppInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  required?: boolean;
  error?: string;
  invalid?: boolean;
  hint?: string;
  icon?: IconName;
  isPassword?: boolean;
  ref?: Ref<TextInputInstance>;
}

export function AppInput({
  label,
  required = false,
  error,
  invalid = false,
  hint,
  icon,
  isPassword = false,
  editable = true,
  multiline,
  ref,
  ...inputProps
}: AppInputProps) {
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const hasError = invalid || !!error;
  const borderColor = hasError ? colors.error : focused ? colors.primary : colors.border;

  return (
    <View style={styles.container}>
      {label ? <FieldLabel label={label} required={required} /> : null}
      <View
        style={[
          styles.field,
          { borderColor, borderWidth: focused || hasError ? 2 : 1 },
          !editable && styles.disabled,
          multiline && styles.multiline,
        ]}>
        {icon ? <Ionicons name={icon} size={20} color={colors.textSecondary} /> : null}
        <TextInput
          ref={ref}
          {...inputProps}
          multiline={multiline}
          editable={editable}
          accessibilityLabel={inputProps.accessibilityLabel ?? label}
          accessibilityState={{ disabled: !editable }}
          secureTextEntry={isPassword && hidden}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.primary}
          maxFontSizeMultiplier={1.6}
          onFocus={(event) => {
            setFocused(true);
            inputProps.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            inputProps.onBlur?.(event);
          }}
          style={[styles.input, multiline && styles.inputMultiline]}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setHidden((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? t('auth.showPassword') : t('auth.hidePassword')}
            style={styles.toggle}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <FieldError message={error} />
      ) : hint ? (
        <AppText variant="caption" color={colors.textSecondary}>
          {hint}
        </AppText>
      ) : null}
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
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  multiline: { alignItems: 'flex-start', paddingVertical: spacing.xs },
  disabled: { backgroundColor: colors.background },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    paddingVertical: spacing.md,
    paddingRight: spacing.sm,
    outlineWidth: 0,
  },
  inputMultiline: { maxHeight: 120, textAlignVertical: 'top' },
  toggle: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
