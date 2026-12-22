import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing } from '@/theme';
import { LANGUAGES } from '@/types';

import { AppText } from './AppText';

export const LanguageSelector = memo(function LanguageSelector({ centered = false }: { centered?: boolean }) {
  const { language, setLanguage, t } = useTranslation();
  return (
    <View style={[styles.container, centered && styles.centered]} accessibilityRole="radiogroup" accessibilityLabel={t('language.title')}>
      {LANGUAGES.map((code) => {
        const selected = code === language;
        return (
          <Pressable
            key={code}
            onPress={() => setLanguage(code)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={[styles.option, selected && styles.optionSelected]}>
            <AppText variant="small" color={selected ? colors.surface : colors.text}>
              {t(`language.${code}`)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    padding: spacing.xs,
    gap: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  centered: { alignSelf: 'center' },
  option: {
    minHeight: layout.minTouchTarget - spacing.sm,
    minWidth: 64,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionSelected: { backgroundColor: colors.primary },
});
