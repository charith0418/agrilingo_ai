import React, { useState } from 'react';
import { ImageBackground, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SideMenuModal } from '../components/SideMenuModal';
import { AppText } from '../components/common/AppText';
import { AppCard } from '../components/common/AppCard';
import { colors, radius, spacing } from '../theme';

const FEATURES = [
  { title: 'Detect Disease', icon: 'camera-outline' as const, route: '/paddy-check', available: true },
  { title: 'Field Assessment', icon: 'leaf-outline' as const, route: '/paddy-check', available: true },
  { title: 'AI Assistant', icon: 'chatbubble-ellipses-outline' as const, available: false },
  { title: 'Fertilizer Calculator', icon: 'calculator-outline' as const, available: false },
  { title: 'Volunteers & Visits', icon: 'people-outline' as const, available: false },
  { title: 'My History', icon: 'bar-chart-outline' as const, available: false },
];

export default function HomeDashboardScreen() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [language, setLanguage] = useState<'English' | 'Sinhala' | 'Tamil'>('English');

  return (
    <SafeAreaView style={styles.safeArea}>
      <SideMenuModal
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        language={language}
        onLanguageChange={setLanguage}
      />

      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          onPress={() => setMenuOpen(true)}
          style={styles.iconButton}
        >
          <Ionicons name="menu-sharp" size={24} color={colors.primary} />
        </Pressable>

        <View style={styles.brand}>
          <Ionicons name="leaf" size={22} color={colors.primary} />
          <View>
            <AppText variant="heading" style={styles.brandTitle}>Govi Saviya AI</AppText>
            <AppText variant="caption" style={styles.brandSub}>Smart Paddy Assistant</AppText>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change language"
          onPress={() => setLanguageOpen((open) => !open)}
          style={styles.iconButton}
        >
          <Ionicons name="language" size={22} color={colors.primary} />
        </Pressable>
      </View>

      {languageOpen && (
        <View style={styles.languageMenu}>
          {(['English', 'Sinhala', 'Tamil'] as const).map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              onPress={() => {
                setLanguage(item);
                setLanguageOpen(false);
              }}
              style={[styles.languageOption, language === item && styles.languageOptionActive]}
            >
              <AppText variant="small" style={language === item ? styles.languageTextActive : undefined}>{item}</AppText>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.content}>
        <ImageBackground
          source={require('../assets/paddy.jpeg')}
          resizeMode="cover"
          style={styles.heroCard}
          imageStyle={styles.heroImage}
        >
          <View style={styles.heroOverlay} />
          <View style={styles.heroContent}>
            <AppText variant="title" style={styles.heroTitle}>Detect Paddy{'\n'}Diseases with AI</AppText>
            <AppText variant="body" style={styles.heroSubtitle}>
              Get early identification, severity and management guidance for your paddy.
            </AppText>
          </View>
        </ImageBackground>

        <AppCard style={styles.infoBanner}>
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <AppText variant="small" style={styles.infoText}>No registration required to detect</AppText>
        </AppCard>

        <View style={styles.grid}>
          {FEATURES.map((item) => (
            <Pressable
              key={item.title}
              accessibilityRole="button"
              accessibilityState={{ disabled: !item.available }}
              onPress={() => item.available && item.route && router.push(item.route as never)}
              style={[styles.tile, !item.available && styles.tileDisabled]}
            >
              <View style={styles.tileIcon}>
                <Ionicons name={item.icon} size={22} color={colors.primary} />
              </View>
              <AppText variant="small" style={styles.tileTitle}>{item.title}</AppText>
              {!item.available && <AppText variant="caption" style={styles.comingSoon}>Coming soon</AppText>}
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.bottomBar}>
        {[
          { label: 'Home', icon: 'home' as const, active: true },
          { label: 'Detect', icon: 'camera-outline' as const, route: '/paddy-check' },
          { label: 'History', icon: 'time-outline' as const },
          { label: 'Profile', icon: 'person-outline' as const },
        ].map((tab) => (
          <Pressable
            key={tab.label}
            accessibilityRole="button"
            onPress={() => tab.route && router.push(tab.route as never)}
            style={styles.tabItem}
          >
            <Ionicons
              name={tab.icon}
              size={20}
              color={tab.active ? colors.primary : colors.textSecondary}
            />
            <AppText variant="caption" style={tab.active ? styles.tabActive : styles.tabText}>{tab.label}</AppText>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  topBar: {
    minHeight: 64,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  brandTitle: { color: colors.primary },
  brandSub: { color: colors.textSecondary },
  languageMenu: {
    position: 'absolute',
    right: spacing.lg,
    top: 62,
    width: 150,
    zIndex: 20,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs,
  },
  languageOption: { minHeight: 44, borderRadius: radius.sm, justifyContent: 'center', paddingHorizontal: spacing.sm },
  languageOptionActive: { backgroundColor: colors.primaryLight },
  languageTextActive: { color: colors.primary, fontWeight: '600' },
  content: { flex: 1, padding: spacing.lg },
  heroCard: { minHeight: 190, borderRadius: radius.lg, overflow: 'hidden' },
  heroImage: { opacity: 0.72 },
  heroOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(28,48,38,0.48)' },
  heroContent: { flex: 1, justifyContent: 'flex-end', padding: spacing.lg },
  heroTitle: { color: colors.surface },
  heroSubtitle: { color: colors.surface, marginTop: spacing.sm, maxWidth: 420 },
  infoBanner: { marginVertical: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  infoText: { color: colors.primary, flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '31%',
    minWidth: 105,
    minHeight: 120,
    flexGrow: 1,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  tileDisabled: { opacity: 0.72 },
  tileIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  tileTitle: { textAlign: 'center', fontWeight: '600' },
  comingSoon: { color: colors.textSecondary, marginTop: spacing.xs },
  bottomBar: {
    minHeight: 68,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tabItem: { flex: 1, minHeight: 64, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  tabActive: { color: colors.primary, fontWeight: '600' },
  tabText: { color: colors.textSecondary },
});
