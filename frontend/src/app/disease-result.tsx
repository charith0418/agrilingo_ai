import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppHeader } from '../components/common/AppHeader';
import { AppScreen } from '../components/common/AppScreen';
import { AppCard } from '../components/common/AppCard';
import { AppText } from '../components/common/AppText';
import { AppButton } from '../components/common/AppButton';
import { StatusMessage } from '../components/common/StatusMessage';
import { colors, radius, spacing } from '../theme';

type SectionKey = 'symptoms' | 'causes' | 'prevention' | 'management';

const COPY = {
  demoNotice: 'Sample result only — no AI model is connected, so this is not a diagnosis.',
  sample: 'Sample disease',
  confidence: 'Sample confidence',
  severity: 'Estimated leaf severity',
  sections: {
    symptoms: {
      title: 'Symptoms',
      body: 'Diamond-shaped lesions with gray centers and brown edges may appear on leaves. Severe infections can also affect stems and panicles.',
    },
    causes: {
      title: 'Causes',
      body: 'Rice blast is caused by the fungus Magnaporthe oryzae. Humid weather and extended leaf wetness can encourage its spread.',
    },
    prevention: {
      title: 'Prevention',
      body: 'Choose resistant varieties, use healthy seed, keep the field clean and avoid excessive nitrogen fertilizer.',
    },
    management: {
      title: 'Management',
      body: 'Monitor the crop and ask a local agriculture officer for advice before using any fungicide. Follow its label and local guidance.',
    },
  },
  scanAgain: 'Scan another leaf',
  save: 'Save Report',
  consult: 'Consult Volunteer',
};

const SECTION_ICONS: Record<SectionKey, keyof typeof Ionicons.glyphMap> = {
  symptoms: 'alert-circle-outline',
  causes: 'flask-outline',
  prevention: 'shield-checkmark-outline',
  management: 'medkit-outline',
};

export default function DiseaseResultScreen() {
  const { imageUri } = useLocalSearchParams<{ imageUri?: string }>();
  const router = useRouter();
  const [expandedSection, setExpandedSection] = useState<SectionKey | null>(null);
  const copy = COPY;
  const sectionKeys = Object.keys(copy.sections) as SectionKey[];

  return (
    <View style={styles.screen}>
      <AppHeader title="Detection Result" />
      <AppScreen>
        <StatusMessage type="info" message={copy.demoNotice} inline />

        <AppCard style={styles.diseaseCard}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.leafThumb} />
          ) : (
            <View style={[styles.leafThumb, styles.leafPlaceholder]}>
              <Ionicons name="leaf" size={32} color={colors.primary} />
            </View>
          )}
          <View style={styles.diseaseInfo}>
            <AppText variant="caption" style={styles.muted}>{copy.sample}</AppText>
            <AppText variant="title" style={styles.diseaseName}>Rice Blast</AppText>
            <AppText variant="caption" style={styles.scientificName}>Magnaporthe oryzae</AppText>
          </View>
          <View style={styles.confidenceBadge}>
            <Ionicons name="checkmark-circle" size={17} color={colors.success} />
            <AppText variant="caption" style={styles.confidenceValue}>94.8%</AppText>
          </View>
        </AppCard>
        <AppText variant="caption" style={styles.confidenceCaption}>{copy.confidence}</AppText>

        <AppCard style={styles.severityCard}>
          <View style={styles.severityHeader}>
            <AppText variant="small" style={styles.severityLabel}>{copy.severity}</AppText>
            <AppText variant="title" style={styles.severityValue}>24.5%</AppText>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: 24.5 }}
            style={styles.severityTrack}
          >
            <View style={styles.severityFill} />
          </View>
        </AppCard>

        <View style={styles.sectionList}>
          {sectionKeys.map((key) => {
            const expanded = expandedSection === key;
            const section = copy.sections[key];
            return (
              <AppCard key={key} style={styles.sectionCard}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  onPress={() => setExpandedSection(expanded ? null : key)}
                  style={styles.sectionButton}
                >
                  <View style={styles.sectionIcon}>
                    <Ionicons name={SECTION_ICONS[key]} size={19} color={colors.primary} />
                  </View>
                  <AppText variant="small" style={styles.sectionTitle}>{section.title}</AppText>
                  <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-forward'}
                    size={18}
                    color={colors.textSecondary}
                  />
                </Pressable>
                {expanded && (
                  <AppText variant="small" style={styles.sectionBody}>{section.body}</AppText>
                )}
              </AppCard>
            );
          })}
        </View>

        <View style={styles.actions}>
          <AppButton title={copy.scanAgain} onPress={() => router.replace('/paddy-check')} />
          <View style={styles.secondaryActions}>
            <AppButton
              title={copy.save}
              variant="outline"
              onPress={() => Alert.alert('Not available', 'Report saving is not connected yet.')}
              style={styles.secondaryButton}
            />
            <AppButton
              title={copy.consult}
              variant="outline"
              onPress={() => Alert.alert('Consult Volunteer', 'This service is coming soon.')}
              style={styles.secondaryButton}
            />
          </View>
        </View>
      </AppScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  diseaseCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md, padding: spacing.md },
  leafThumb: { width: 68, height: 68, borderRadius: radius.md },
  leafPlaceholder: { backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  diseaseInfo: { flex: 1 },
  muted: { color: colors.textSecondary },
  diseaseName: { color: colors.primary, marginTop: 2 },
  scientificName: { color: colors.textSecondary, fontStyle: 'italic', marginTop: 2 },
  confidenceBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minWidth: 52,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  confidenceValue: { color: colors.primary, fontWeight: '700' },
  confidenceCaption: { textAlign: 'right', color: colors.textSecondary, marginTop: spacing.xs },
  severityCard: { marginTop: spacing.sm },
  severityHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  severityLabel: { color: colors.textSecondary },
  severityValue: { color: colors.primary },
  severityTrack: { height: 10, borderRadius: 5, backgroundColor: colors.border, overflow: 'hidden' },
  severityFill: { width: '24.5%', height: '100%', borderRadius: 5, backgroundColor: colors.primary },
  sectionList: { gap: spacing.sm, marginTop: spacing.md },
  sectionCard: { paddingVertical: spacing.xs, paddingHorizontal: spacing.md },
  sectionButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionIcon: { width: 34, height: 34, borderRadius: radius.sm, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { flex: 1, color: colors.text, fontWeight: '600' },
  sectionBody: { color: colors.textSecondary, lineHeight: 21, paddingLeft: 42, paddingBottom: spacing.md },
  actions: { gap: spacing.sm, marginTop: spacing.lg },
  secondaryActions: { flexDirection: 'row', gap: spacing.sm },
  secondaryButton: { flex: 1, paddingHorizontal: spacing.sm },
});
