import { memo } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing } from '@/theme';
import type { ChatSuggestionCategory } from '@/types';

const CATEGORIES: readonly ChatSuggestionCategory[] = ['disease', 'fertilizer', 'varieties', 'field'];

interface SuggestionChipsProps {
  onSelect: (question: string) => void;
  disabled?: boolean;
}

export const SuggestionChips = memo(function SuggestionChips({ onSelect, disabled }: SuggestionChipsProps) {
  const { t } = useTranslation();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">
      {CATEGORIES.map((category) => {
        const question = t(`chat.suggestionQuestions.${category}`);
        return (
          <Pressable
            key={category}
            disabled={disabled}
            onPress={() => onSelect(question)}
            accessibilityRole="button"
            accessibilityHint={question}
            accessibilityState={{ disabled: !!disabled }}
            style={({ pressed }) => [styles.chip, pressed && styles.chipPressed, disabled && styles.disabled]}>
            <AppText variant="small" color={colors.primary}>
              {t(`chat.suggestions.${category}`)}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  container: { gap: spacing.sm, paddingHorizontal: layout.screenPadding, paddingVertical: spacing.sm },
  chip: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.primaryLight,
  },
  chipPressed: { backgroundColor: colors.border },
  disabled: { opacity: 0.5 },
});
