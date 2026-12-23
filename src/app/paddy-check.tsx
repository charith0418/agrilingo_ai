import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native';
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
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const scanLinePosition = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!imageUri || !isAnalyzing) return;

    const timeout = setTimeout(() => {
      router.replace({ pathname: '/disease-result', params: { imageUri } });
    }, 1400);

    return () => clearTimeout(timeout);
  }, [imageUri, isAnalyzing, router]);

  useEffect(() => {
    if (!isAnalyzing) {
      scanLinePosition.setValue(0);
      return;
    }

    const scanAnimation = Animated.loop(
      Animated.timing(scanLinePosition, {
        toValue: 180,
        duration: 900,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    scanAnimation.start();

    return () => scanAnimation.stop();
  }, [isAnalyzing, scanLinePosition]);

  const startAssessment = (uri: string) => {
    setImageUri(uri);
    setIsAnalyzing(true);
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
      startAssessment(result.assets[0].uri);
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
      startAssessment(result.assets[0].uri);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader title="Paddy Disease Detection" />
      <AppScreen>
        <View style={styles.stepper}>
          {['Choose photo', 'Analyze', 'Result'].map((label, index) => {
            const active = isAnalyzing ? index < 2 : index === 0;
            return (
              <React.Fragment key={label}>
                {index > 0 && <View style={styles.stepLine} />}
                <View style={styles.step}>
                  <View style={[styles.stepCircle, active && styles.stepActive]}>
                    {isAnalyzing && index === 1 ? (
                      <Ionicons name="sync" size={16} color={colors.surface} />
                    ) : (
                      <AppText variant="caption" style={active ? styles.stepNumberActive : undefined}>
                        {index + 1}
                      </AppText>
                    )}
                  </View>
                  <AppText variant="caption" style={active ? styles.stepLabelActive : styles.stepLabel}>
                    {label}
                  </AppText>
                </View>
              </React.Fragment>
            );
          })}
        </View>

        <AppText variant="title" style={styles.title}>
          {isAnalyzing ? 'Analyzing your leaf' : 'Scan a paddy leaf'}
        </AppText>
        <AppText variant="body" style={styles.subtitle}>
          {isAnalyzing
            ? 'Preparing a sample assessment. This demo does not run an AI model.'
            : 'Take a photo or choose one from your gallery to check for possible disease.'}
        </AppText>

        <View style={styles.frame}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImage} />
          ) : (
            <View style={styles.placeholder}>
              <Ionicons name="leaf" size={70} color={colors.primary} />
              <AppText variant="small" style={styles.placeholderText}>Place a paddy leaf in the frame</AppText>
            </View>
          )}
          <View pointerEvents="none" style={styles.scanFrame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
            {isAnalyzing && (
              <Animated.View
                style={[
                  styles.scanLine,
                  { transform: [{ translateY: scanLinePosition }] },
                ]}
              />
            )}
          </View>
        </View>

        {isAnalyzing ? (
          <AppCard style={styles.progressCard}>
            <View style={styles.progressTitle}>
              <Ionicons name="scan-outline" size={20} color={colors.primary} />
              <AppText variant="small" style={styles.progressLabel}>Checking leaf image…</AppText>
              <AppText variant="small" style={styles.progressPercent}>78%</AppText>
            </View>
            <View style={styles.progressTrack}>
              <View style={styles.progressFill} />
            </View>
          </AppCard>
        ) : (
          <>
            <AppCard style={styles.guideCard}>
              <AppText variant="heading" style={styles.guideTitle}>For a clearer assessment</AppText>
              {[
                'Capture one leaf in focus.',
                'Use bright, even natural light.',
                'Keep the leaf close and fully visible.',
              ].map((item) => (
                <View key={item} style={styles.guideRow}>
                  <Ionicons name="checkmark-circle" size={19} color={colors.success} />
                  <AppText variant="small" style={styles.guideText}>{item}</AppText>
                </View>
              ))}
            </AppCard>

            <View style={styles.actions}>
              <AppButton label="Select from Gallery" variant="outline" onPress={pickFromGallery} style={styles.galleryButton} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Take photo"
                onPress={takePhoto}
                style={({ pressed }) => [styles.captureButton, pressed && styles.pressed]}
              >
                <Ionicons name="camera" size={22} color={colors.surface} />
                <AppText variant="small" style={styles.captureText}>Take Photo</AppText>
              </Pressable>
            </View>
          </>
        )}
      </AppScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  step: { alignItems: 'center', minWidth: 82 },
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
  stepLine: { height: 2, width: 26, backgroundColor: colors.border, marginBottom: 20 },
  title: { color: colors.text, textAlign: 'center' },
  subtitle: { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs, marginBottom: spacing.lg },
  frame: {
    height: 285,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.primaryLight,
    position: 'relative',
  },
  previewImage: { width: '100%', height: '100%' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  placeholderText: { marginTop: spacing.md, color: colors.textSecondary },
  scanFrame: { ...StyleSheet.absoluteFill, margin: 30 },
  corner: { position: 'absolute', width: 35, height: 35, borderColor: colors.surface },
  topLeft: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 8 },
  topRight: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 8 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 8 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 8 },
  scanLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#24d98b',
    shadowColor: '#24d98b',
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 5,
  },
  guideCard: { marginTop: spacing.lg },
  guideTitle: { color: colors.primary, marginBottom: spacing.xs },
  guideRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  guideText: { flex: 1 },
  actions: { marginTop: spacing.lg, gap: spacing.sm },
  galleryButton: { width: '100%' },
  captureButton: {
    minHeight: 52,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  captureText: { color: colors.surface, fontWeight: '600' },
  pressed: { opacity: 0.85 },
  progressCard: { marginTop: spacing.lg },
  progressTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  progressLabel: { flex: 1, color: colors.text },
  progressPercent: { color: colors.primary, fontWeight: '700' },
  progressTrack: { height: 8, backgroundColor: colors.border, borderRadius: 4, marginTop: spacing.md, overflow: 'hidden' },
  progressFill: { width: '78%', height: '100%', borderRadius: 4, backgroundColor: colors.primary },
});
