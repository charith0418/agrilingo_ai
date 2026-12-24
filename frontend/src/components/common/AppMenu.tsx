import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTranslation } from '@/context/LanguageContext';
import type { TranslationKey } from '@/i18n';
import { colors, layout, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import type { IconName } from './icons';
import { LanguageSelector } from './LanguageSelector';

interface AppMenuProps {
  visible: boolean;
  onClose: () => void;
}

const MENU_ITEMS: readonly { icon: IconName; label: TranslationKey; href: Href }[] = [
  { icon: 'home', label: 'tabs.home', href: '/' },
  { icon: 'time', label: 'history.title', href: '/history' },
  { icon: 'document-text', label: 'reports.title', href: '/reports' },
  { icon: 'calculator', label: 'fertilizer.title', href: '/fertilizer' },
  { icon: 'chatbubble-ellipses', label: 'chat.title', href: '/chat' },
  { icon: 'person', label: 'profile.title', href: '/profile' },
];

export function AppMenu({ visible, onClose }: AppMenuProps) {
  const { t } = useTranslation();

  const open = (href: Href) => {
    onClose();
    router.navigate(href);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <SafeAreaView style={styles.panel} edges={['top', 'bottom', 'left']}>
          <View style={styles.brand}>
            <Ionicons name="leaf" size={28} color={colors.gold} />
            <View style={styles.flex}>
              <AppText variant="heading" color={colors.onHeader}>
                {t('common.appName')}
              </AppText>
              <AppText variant="caption" color={colors.onHeader}>
                {t('common.farmerServices')}
              </AppText>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              style={styles.close}>
              <Ionicons name="close" size={24} color={colors.onHeader} />
            </Pressable>
          </View>
          <ScrollView style={styles.listArea} contentContainerStyle={styles.list}>
            {MENU_ITEMS.map((item) => (
              <Pressable
                key={item.label}
                onPress={() => open(item.href)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}>
                <Ionicons name={item.icon} size={22} color={colors.secondary} />
                <AppText variant="bodyStrong" style={styles.flex}>
                  {t(item.label)}
                </AppText>
              </Pressable>
            ))}
            <View style={styles.language}>
              <LanguageSelector />
            </View>
          </ScrollView>
        </SafeAreaView>
        <Pressable style={styles.flex} onPress={onClose} accessibilityLabel={t('common.close')} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', backgroundColor: colors.overlay },
  flex: { flex: 1 },
  panel: { width: '84%', maxWidth: 340, backgroundColor: colors.header },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    paddingVertical: spacing.lg,
  },
  close: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listArea: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, gap: spacing.md },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  itemPressed: { backgroundColor: colors.primaryLight },
  language: { marginTop: spacing.sm },
});
