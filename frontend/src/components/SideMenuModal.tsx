import React, { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AppText } from './common/AppText';
import { colors, radius, spacing } from '../theme';
import { useAccountRole } from './onboarding/AccountRoleGate';

interface SideMenuModalProps {
  visible: boolean;
  onClose: () => void;
  language: 'English' | 'Sinhala' | 'Tamil';
  onLanguageChange: (language: 'English' | 'Sinhala' | 'Tamil') => void;
}

const ACCOUNT_LABELS = {
  English: {
    account: 'Account',
    switch: 'Switch account type',
  },
  Sinhala: {
    account: 'ගිණුම',
    switch: 'ගිණුම් වර්ගය මාරු කරන්න',
  },
  Tamil: {
    account: 'கணக்கு',
    switch: 'கணக்கு வகையை மாற்றவும்',
  },
} as const;

export const SideMenuModal: React.FC<SideMenuModalProps> = ({
  visible,
  onClose,
  language,
  onLanguageChange,
}) => {
  const router = useRouter();
  const [langOpen, setLangOpen] = useState(true);
  const { openAccountPicker } = useAccountRole();
  const labels = ACCOUNT_LABELS[language];
  const pendingSwitch = useRef(false);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigateTo = (path?: string) => {
    onClose();
    if (path) router.push(path as never);
  };

  const unavailable = () => {
    onClose();
  };

  // Prefer opening the role picker after the existing native modal disappears.
  // The timeout is a fallback for platforms which do not emit onDismiss.
  const finishAccountSwitch = () => {
    if (!pendingSwitch.current) return;
    pendingSwitch.current = false;
    if (fallback.current !== null) {
      clearTimeout(fallback.current);
      fallback.current = null;
    }
    openAccountPicker();
  };

  const switchAccountType = () => {
    if (pendingSwitch.current) return;
    pendingSwitch.current = true;
    fallback.current = setTimeout(finishAccountSwitch, 500);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      onDismiss={finishAccountSwitch}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel="Close menu"
          style={styles.backdrop}
          onPress={onClose}
        />

        <View style={styles.drawer}>
          <View style={styles.header}>
            <AppText variant="heading" style={{ color: colors.primary }}>
              Govi Saviya AI
            </AppText>

            <AppText variant="caption" style={{ color: colors.textSecondary }}>
              Smart Paddy Assistant
            </AppText>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <AppText variant="caption" style={styles.sectionLabel}>
              Language
            </AppText>

            <Pressable
              accessibilityRole="button"
              onPress={() => setLangOpen((open) => !open)}
              style={styles.menuItem}
            >
              <Ionicons name="language-outline" size={20} color={colors.primary} />
              <AppText variant="body" style={{ flex: 1 }}>{language}</AppText>
              <Ionicons
                name={langOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>

            {langOpen && (
              <View style={styles.langBox}>
                {(['English', 'Sinhala', 'Tamil'] as const).map((item) => (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    onPress={() => onLanguageChange(item)}
                    style={[
                      styles.langItem,
                      language === item && styles.langItemActive,
                    ]}
                  >
                    <AppText
                      variant="small"
                      style={language === item ? styles.langTextActive : undefined}
                    >
                      {item}
                    </AppText>
                  </Pressable>
                ))}
              </View>
            )}

            <AppText variant="caption" style={styles.sectionLabel}>
              Services
            </AppText>

            {[
              { label: 'Detect Disease', icon: 'camera-outline' as const, path: '/paddy-check' },
              { label: 'Field Assessment', icon: 'leaf-outline' as const, path: '/field-assessment' },
              { label: 'Fertilizer Calculator', icon: 'calculator-outline' as const },
              { label: 'Volunteers & Visits', icon: 'people-outline' as const },
              { label: 'My History & Reports', icon: 'bar-chart-outline' as const },
            ].map((item) => (
              <Pressable
                key={item.label}
                accessibilityRole="button"
                onPress={() => item.path ? navigateTo(item.path) : unavailable()}
                style={styles.menuItem}
              >
                <Ionicons
                  name={item.icon}
                  size={20}
                  color={item.path ? colors.primary : colors.textSecondary}
                />

                <AppText
                  variant="small"
                  style={{
                    flex: 1,
                    color: item.path ? colors.text : colors.textSecondary,
                  }}
                >
                  {item.label}
                </AppText>

                {!item.path && (
                  <AppText variant="caption" style={{ color: colors.textSecondary }}>
                    Soon
                  </AppText>
                )}
              </Pressable>
            ))}

            {/* Account type selection */}
            <AppText variant="caption" style={styles.sectionLabel}>
              {labels.account}
            </AppText>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={labels.switch}
              onPress={switchAccountType}
              style={({ pressed }) => [
                styles.accountItem,
                pressed && { opacity: 0.65 },
              ]}
            >
              <Ionicons
                name="swap-horizontal-outline"
                size={23}
                color={colors.primary}
              />

              <AppText variant="body" style={styles.accountText}>
                {labels.switch}
              </AppText>

              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.primary}
              />
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row-reverse',
    backgroundColor: 'rgba(28,48,38,0.42)',
  },
  drawer: {
    width: '82%',
    maxWidth: 320,
    backgroundColor: colors.surface,
    paddingTop: spacing.xxl,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  backdrop: { flex: 1 },
  header: {
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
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
  langBox: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.xs,
  },
  langItem: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
  },
  langItemActive: {
    backgroundColor: colors.primaryLight,
  },
  langTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    minHeight: 54,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  accountText: {
    flex: 1,
    color: colors.primary,
    fontWeight: '700',
  },
});