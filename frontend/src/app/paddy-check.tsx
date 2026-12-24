import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { AppScreen } from '../components/common/AppScreen';
import { AppHeader } from '../components/common/AppHeader';
import { AppCard } from '../components/common/AppCard';
import { AppText } from '../components/common/AppText';
import { AppButton } from '../components/common/AppButton';
import { colors, radius, spacing } from '../theme';

export default function PaddyCheckScreen() {
  const router = useRouter();
  const [imageUri, setImageUri] = useState<string | null>(null);

  const goToResult = (uri: string) => {
    router.push({ pathname: '/disease-result', params: { imageUri: uri } });
  };

  const pickFromGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow gallery access.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      goToResult(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow camera access.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.85 });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      goToResult(result.assets[0].uri);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="Detect Paddy Disease" />
      <AppScreen>
        <View style={styles.stepper}>
          {['Photo', 'Analyze', 'Result'].map((label, index) => (
            <React.Fragment key={label}>
              {index > 0 && <View style={styles.stepLine} />}
              <View style={styles.step}>
                <View style={[styles.stepCircle, index === 0 && styles.stepActive]}>
                  <AppText variant="caption" style={index === 0 ? styles.stepNumberActive : undefined}>{index + 1}</AppText>
                </View>
                <AppText variant="caption" style={index === 0 ? styles.stepLabelActive : styles.stepLabel}>{label}</AppText>
              </View>
            </React.Fragment>
          ))}
        </View>

        <AppCard style={styles.previewCard}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImage} />
          ) : (
            <View style={styles.placeholder}>
              <Ionicons name="leaf-outline" size={48} color={colors.primary} />
              <AppText variant="body" style={styles.placeholderText}>
                Position a paddy leaf inside the frame
              </AppText>
            </View>
          )}
        </AppCard>

        <AppCard style={styles.guideCard}>
          <AppText variant="heading" style={styles.guideTitle}>Photo guidelines</AppText>
          {[
            'Take a clear photo of a paddy leaf.',
            'Use good natural lighting.',
            'Avoid blurry or distant images.',
          ].map((item) => (
            <View key={item} style={styles.guideRow}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <AppText variant="small" style={{ flex: 1 }}>{item}</AppText>
            </View>
          ))}
        </AppCard>

        <View style={styles.actions}>
          <AppButton title="Gallery" variant="outline" onPress={pickFromGallery} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Take photo"
            onPress={takePhoto}
            style={styles.captureButton}
          >
            <Ionicons name="camera" size={28} color={colors.surface} />
          </Pressable>
        </View>
      </AppScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  step: { alignItems: 'center', minWidth: 70 },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepNumberActive: { color: colors.surface, fontWeight: '700' },
  stepLabel: { color: colors.textSecondary, marginTop: spacing.xs },
  stepLabelActive: { color: colors.primary, fontWeight: '600', marginTop: spacing.xs },
  stepLine: { height: 2, width: 36, backgroundColor: colors.border, marginBottom: 20 },
  previewCard: { height: 300, padding: spacing.sm, justifyContent: 'center' },
  previewImage: { width: '100%', height: '100%', borderRadius: radius.md },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight, borderRadius: radius.md },
  placeholderText: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.md, maxWidth: 260 },
  guideCard: { marginTop: spacing.lg },
  guideTitle: { color: colors.primary, marginBottom: spacing.sm },
  guideRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  actions: { marginTop: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  captureButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

