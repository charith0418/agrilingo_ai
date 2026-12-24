import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { AppHeader } from '../components/common/AppHeader';
import { AppScreen } from '../components/common/AppScreen';
import { AppCard } from '../components/common/AppCard';
import { AppText } from '../components/common/AppText';
import { AppButton } from '../components/common/AppButton';
import { StatusMessage } from '../components/common/StatusMessage';
import { colors, radius, spacing } from '../theme';

type TabKey = 'Information' | 'Management' | 'Prevention';

const TAB_CONTENT: Record<TabKey, { heading: string; body: string }> = {
  Information: {
    heading: 'About Brown Spot',
    body: 'A common fungal disease that appears as brown oval spots with a yellow halo. This is a preliminary AI assessment and should be confirmed by a local agriculture expert.',
  },
  Management: {
    heading: 'Recommended Management',
    body: 'Improve field drainage, balance fertilizer use and consult an agriculture officer before applying a recommended fungicide.',
  },
  Prevention: {
    heading: 'Prevention Tips',
    body: 'Use certified disease-free seed, maintain field sanitation and avoid excess nitrogen fertilizer.',
  },
};

export default function DiseaseResultScreen() {
  const { imageUri } = useLocalSearchParams<{ imageUri?: string }>();
  const [activeTab, setActiveTab] = useState<TabKey>('Information');

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="Disease Result & Guidance" />
      <AppScreen>
        <StatusMessage
          type="info"
          message="Demo assessment - not live field confirmation"
          inline
        />

        <AppCard style={styles.topCard}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.leafThumb} />
          ) : (
            <View style={[styles.leafThumb, styles.placeholder]}>
              <Ionicons name="leaf" size={32} color={colors.primary} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <AppText variant="caption" style={{ color: colors.textSecondary }}>Possible disease</AppText>
            <AppText variant="title" style={{ color: colors.primary, marginTop: spacing.xs }}>Brown Spot</AppText>
            <AppText variant="small" style={{ color: colors.textSecondary, fontStyle: 'italic' }}>(Cochliobolus miyabeanus)</AppText>
          </View>
        </AppCard>

        <AppCard style={styles.severityCard}>
          <View style={styles.severityHeader}>
            <Ionicons name="warning" size={20} color={colors.warning} />
            <AppText variant="heading" style={{ color: colors.warning }}>Severity: Moderate</AppText>
          </View>
        </AppCard>

        <View style={styles.tabRow}>
          {(['Information', 'Management', 'Prevention'] as TabKey[]).map((tab) => {
            const active = activeTab === tab;
            return (
              <Pressable
                key={tab}
                accessibilityRole="button"
                onPress={() => setActiveTab(tab)}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <AppText variant="small" style={active ? styles.tabTextActive : styles.tabText}>{tab}</AppText>
              </Pressable>
            );
          })}
        </View>

        <AppCard style={styles.detailCard}>
          <AppText variant="heading" style={{ color: colors.primary, marginBottom: spacing.sm }}>
            {TAB_CONTENT[activeTab].heading}
          </AppText>
          <AppText variant="body" style={{ color: colors.textSecondary }}>
            {TAB_CONTENT[activeTab].body}
          </AppText>
        </AppCard>

        <View style={styles.actionRow}>
          <AppButton
            title="Save Report"
            onPress={() =>
              Alert.alert('Not available', 'Report saving is not connected yet.')
            }
          />
         <AppButton
            title="Consult Volunteer"
            variant="outline"
            onPress={() => Alert.alert('Consult Volunteer', 'This service is coming soon.')}
          />
        </View>
      </AppScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  topCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.lg },
  leafThumb: { width: 88, height: 88, borderRadius: radius.md },
  placeholder: { backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  severityCard: { marginTop: spacing.md, borderColor: colors.warning },
  severityHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tabRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  tabPill: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { color: colors.textSecondary, textAlign: 'center' },
  tabTextActive: { color: colors.surface, fontWeight: '600', textAlign: 'center' },
  detailCard: { marginTop: spacing.md },
  actionRow: { marginTop: spacing.lg, gap: spacing.sm },
});

