import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AppText } from './common/AppText';
import { colors, radius, spacing } from '../theme';

interface SideMenuModalProps {
  visible: boolean;
  onClose: () => void;
  language: 'English' | 'Sinhala' | 'Tamil';
  onLanguageChange: (language: 'English' | 'Sinhala' | 'Tamil') => void;
}

export const SideMenuModal: React.FC<SideMenuModalProps> = ({
  visible,
  onClose,
  language,
  onLanguageChange,
}) => {
  const router = useRouter();
  const [langOpen, setLangOpen] = useState(true);

  const navigateTo = (path?: string) => {
    onClose();
    if (path) router.push(path as never);
  };

  const unavailable = (label: string) => {
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable accessibilityLabel="Close menu" style={styles.backdrop} onPress={onClose} />
        <View style={styles.drawer}>
          <View style={styles.header}>
            <AppText variant="heading" style={{ color: colors.primary }}>Govi Saviya AI</AppText>
            <AppText variant="caption" style={{ color: colors.textSecondary }}>Smart Paddy Assistant</AppText>
          </View>

          <ScrollView>
            <AppText variant="caption" style={styles.sectionLabel}>Language</AppText>
            <Pressable
              accessibilityRole="button"
              onPress={() => setLangOpen((open) => !open)}
              style={styles.menuItem}
            >
              <Ionicons name="language-outline" size={20} color={colors.primary} />
              <AppText variant="body" style={{ flex: 1 }}>{language}</AppText>
              <Ionicons name={langOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSecondary} />
            </Pressable>

            {langOpen && (
              <View style={styles.langBox}>
                {(['English', 'Sinhala', 'Tamil'] as const).map((item) => (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    onPress={() => onLanguageChange(item)}
                    style={[styles.langItem, language === item && styles.langItemActive]}
                  >
                    <AppText variant="small" style={language === item ? styles.langTextActive : undefined}>{item}</AppText>
                  </Pressable>
                ))}
              </View>
            )}

            <AppText variant="caption" style={styles.sectionLabel}>Services</AppText>
            {[
              { label: 'Detect Disease', icon: 'camera-outline' as const, path: '/paddy-check' },
              { label: 'Field Assessment', icon: 'leaf-outline' as const, path: '/paddy-check' },
              { label: 'AI Assistant', icon: 'chatbubble-ellipses-outline' as const },
              { label: 'Fertilizer Calculator', icon: 'calculator-outline' as const },
              { label: 'Volunteers & Visits', icon: 'people-outline' as const },
              { label: 'My History & Reports', icon: 'bar-chart-outline' as const },
            ].map((item) => (
              <Pressable
                key={item.label}
                accessibilityRole="button"
                onPress={() => item.path ? navigateTo(item.path) : unavailable(item.label)}
                style={styles.menuItem}
              >
                <Ionicons name={item.icon} size={20} color={item.path ? colors.primary : colors.textSecondary} />
                <AppText variant="small" style={{ flex: 1, color: item.path ? colors.text : colors.textSecondary }}>
                  {item.label}
                </AppText>
                {!item.path && <AppText variant="caption" style={{ color: colors.textSecondary }}>Soon</AppText>}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row-reverse', backgroundColor: 'rgba(28,48,38,0.42)' },
  drawer: {
    width: '82%',
    maxWidth: 320,
    backgroundColor: colors.surface,
    paddingTop: spacing.xxl,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  backdrop: { flex: 1 },
  header: { paddingBottom: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  sectionLabel: {
    color: colors.primary,
    fontWeight: '600',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  menuItem: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  langBox: { backgroundColor: colors.background, borderRadius: radius.md, padding: spacing.xs },
  langItem: { minHeight: 44, justifyContent: 'center', borderRadius: radius.sm, paddingHorizontal: spacing.sm },
  langItemActive: { backgroundColor: colors.primaryLight },
  langTextActive: { color: colors.primary, fontWeight: '600' },
});
