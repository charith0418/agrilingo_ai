import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import Ionicons from
  '@expo/vector-icons/Ionicons';

import * as ImagePicker from
  'expo-image-picker';

import { useRouter } from 'expo-router';

import { StatusBar } from 'expo-status-bar';

import {
  useTranslation,
} from '@/context/LanguageContext';
import { useAppTheme } from '@/context/ThemeContext';
import { assessLeaf, DetectionError, storeDetectionResult, type LeafPhoto } from '@/services/detectionApi';

// ========================================
// THEME
// ========================================

const LIGHT = {
  background: '#F5F8F2',
  surface: '#FFFFFF',
  text: '#172D21',
  muted: '#65756A',
  primary: '#176B42',
  primaryLight: '#E5F1E1',
  border: '#DFE7DB',
  button: '#176B42',
};

const DARK: typeof LIGHT = {
  background: '#111D17',
  surface: '#203128',
  text: '#F0F5ED',
  muted: '#B4C3B7',
  primary: '#A4D795',
  primaryLight: '#2B4835',
  border: '#384D3F',
  button: '#176B42',
};

// ========================================
// LANGUAGE SUPPORT
// ========================================

const COPY = {
  en: {
    title: 'Disease Detection',
    heading: 'Scan a paddy leaf',
    description:
      'Take a clear photo or choose one from your gallery.',
    photo: 'Photo',
    analyze: 'Analyze',
    result: 'Result',
    addPhoto: 'Add a leaf photo',
    addDescription: 'Camera or gallery',
    camera: 'Camera',
    gallery: 'Gallery',
    analyzeLeaf: 'Analyze Leaf',
    change: 'Change photo',
    tips: 'Tips for a clear photo',
    tip1: 'Capture one leaf clearly.',
    tip2: 'Use good natural lighting.',
    tip3: 'Avoid blurry or distant photos.',
    scanning: 'Analyzing your leaf…',
    demo:
      'AI assessment is preliminary. Seek agricultural advice before treatment.',
    permission: 'Permission required',
    cameraPermission:
      'Please allow camera access.',
    galleryPermission:
      'Please allow gallery access.',
    error: 'Unable to open image picker.',
    back: 'Go back',
    theme: 'Change theme',
    cancel: 'Cancel',
  },

  si: {
    title: 'වී රෝග හඳුනාගැනීම',
    heading: 'වී පත්‍රයක් පරීක්ෂා කරන්න',
    description:
      'පැහැදිලි ඡායාරූපයක් ගන්න හෝ ගැලරියෙන් තෝරන්න.',
    photo: 'ඡායාරූපය',
    analyze: 'විශ්ලේෂණය',
    result: 'ප්‍රතිඵලය',
    addPhoto: 'පත්‍ර ඡායාරූපයක් එක් කරන්න',
    addDescription: 'කැමරාව හෝ ගැලරිය',
    camera: 'කැමරාව',
    gallery: 'ගැලරිය',
    analyzeLeaf: 'පත්‍රය පරීක්ෂා කරන්න',
    change: 'ඡායාරූපය වෙනස් කරන්න',
    tips: 'හොඳ ඡායාරූපයක් සඳහා උපදෙස්',
    tip1: 'එක් පත්‍රයක් පැහැදිලිව ඡායාරූපගත කරන්න.',
    tip2: 'හොඳ ස්වාභාවික ආලෝකය භාවිත කරන්න.',
    tip3: 'අපැහැදිලි ඡායාරූප භාවිත නොකරන්න.',
    scanning: 'පත්‍රය විශ්ලේෂණය කරමින්…',
    demo:
      'මෙය මූලික AI ඇගයීමකි. ප්‍රතිකාරයට පෙර කෘෂිකර්ම උපදෙස් ලබාගන්න.',
    permission: 'අවසරය අවශ්‍යයි',
    cameraPermission:
      'කැමරාව සඳහා අවසර ලබාදෙන්න.',
    galleryPermission:
      'ගැලරිය සඳහා අවසර ලබාදෙන්න.',
    error: 'ඡායාරූපය විවෘත කළ නොහැක.',
    back: 'ආපසු',
    theme: 'තේමාව වෙනස් කරන්න',
    cancel: 'අවලංගු කරන්න',
  },

  ta: {
    title: 'நெல் நோய் கண்டறிதல்',
    heading: 'நெல் இலையை ஸ்கேன் செய்யுங்கள்',
    description:
      'தெளிவான படத்தை எடுக்கவும் அல்லது கேலரியிலிருந்து தேர்வு செய்யவும்.',
    photo: 'படம்',
    analyze: 'பகுப்பாய்வு',
    result: 'முடிவு',
    addPhoto: 'இலைப் படத்தைச் சேர்க்கவும்',
    addDescription: 'கேமரா அல்லது கேலரி',
    camera: 'கேமரா',
    gallery: 'கேலரி',
    analyzeLeaf: 'இலையைப் பகுப்பாய்வு செய்க',
    change: 'படத்தை மாற்றவும்',
    tips: 'தெளிவான படத்திற்கான குறிப்புகள்',
    tip1: 'ஒரு இலையைத் தெளிவாகப் படம் எடுக்கவும்.',
    tip2: 'இயற்கையான வெளிச்சத்தைப் பயன்படுத்தவும்.',
    tip3: 'மங்கலான படங்களைத் தவிர்க்கவும்.',
    scanning: 'இலையைப் பகுப்பாய்வு செய்கிறது…',
    demo:
      'இது ஆரம்ப AI மதிப்பீடு. சிகிச்சைக்கு முன் விவசாய ஆலோசனையைப் பெறுங்கள்.',
    permission: 'அனுமதி தேவை',
    cameraPermission:
      'கேமரா அணுகலை அனுமதிக்கவும்.',
    galleryPermission:
      'கேலரி அணுகலை அனுமதிக்கவும்.',
    error: 'படத்தைத் திறக்க முடியவில்லை.',
    back: 'பின்செல்',
    theme: 'தீமை மாற்றவும்',
    cancel: 'ரத்து செய்',
  },
};

const REQUEST_ERRORS = {
  en: {
    config: 'The detection server address is not configured.',
    format: 'Choose a JPEG or PNG photograph.',
    size: 'Choose an image smaller than 10 MB.',
    timeout: 'The server took too long. Try again.',
    network: 'Cannot reach the detection server. Check Wi-Fi and try again.',
    server: 'The server could not analyze this photo. Try another photo or try again.',
    invalid: 'The server returned an incomplete result. Try again.',
    cancelled: 'Analysis cancelled.',
  },
  si: {
    config: 'පරීක්ෂණ සේවාදායකයේ ලිපිනය සකසා නැත.',
    format: 'JPEG හෝ PNG ඡායාරූපයක් තෝරන්න.',
    size: '10 MB ට අඩු ඡායාරූපයක් තෝරන්න.',
    timeout: 'විශ්ලේෂණයට වැඩි කාලයක් ගත විය. නැවත උත්සාහ කරන්න.',
    network: 'සේවාදායකයට සම්බන්ධ විය නොහැක. Wi-Fi පරීක්ෂා කරන්න.',
    server: 'මෙම ඡායාරූපය පරීක්ෂා කළ නොහැක. නැවත උත්සාහ කරන්න.',
    invalid: 'අසම්පූර්ණ ප්‍රතිඵලයක් ලැබී ඇත. නැවත උත්සාහ කරන්න.',
    cancelled: 'පරීක්ෂණය අවලංගු කරන ලදී.',
  },
  ta: {
    config: 'கண்டறிதல் சேவையக முகவரி அமைக்கப்படவில்லை.',
    format: 'JPEG அல்லது PNG படத்தைத் தேர்ந்தெடுக்கவும்.',
    size: '10 MB க்கும் குறைவான படத்தைத் தேர்ந்தெடுக்கவும்.',
    timeout: 'சேவையகத்தின் பதில் தாமதமானது. மீண்டும் முயற்சிக்கவும்.',
    network: 'சேவையகத்துடன் இணைக்க முடியவில்லை. Wi-Fi ஐ சரிபார்க்கவும்.',
    server: 'இந்தப் படத்தைப் பகுப்பாய்வு செய்ய முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
    invalid: 'முழுமையற்ற முடிவு கிடைத்தது. மீண்டும் முயற்சிக்கவும்.',
    cancelled: 'பகுப்பாய்வு ரத்து செய்யப்பட்டது.',
  },
};

type IconName =
  keyof typeof Ionicons.glyphMap;

// ========================================
// MAIN DISEASE DETECTION SCREEN
// ========================================

export default function PaddyCheckScreen() {
  const router = useRouter();

  const { language } = useTranslation();

  const { dark, toggleTheme } = useAppTheme();

  const [photo, setPhoto] = useState<LeafPhoto | null>(null);
  const imageUri = photo?.uri ?? null;
  const requestRef = useRef<AbortController | null>(null);

  const [picking, setPicking] =
    useState(false);

  const [isAnalyzing, setIsAnalyzing] =
    useState(false);

  const [reduceMotion, setReduceMotion] =
    useState(true);

  const [frameHeight, setFrameHeight] =
    useState(260);

  const scanProgress =
    useRef(new Animated.Value(0)).current;

  const C = dark ? DARK : LIGHT;

  const s = createStyles(C);

  const copy =
    COPY[language] ?? COPY.en;

  useEffect(() => () => {
    requestRef.current?.abort();
    requestRef.current = null;
  }, []);

  const cancelAnalysis = () => {
    requestRef.current?.abort();
    requestRef.current = null;
    setIsAnalyzing(false);
  };

  // ========================================
  // REDUCED MOTION SUPPORT
  // ========================================

  useEffect(() => {
    let active = true;

    AccessibilityInfo
      .isReduceMotionEnabled()
      .then(value => {
        if (active) {
          setReduceMotion(value);
        }
      })
      .catch(() => undefined);

    const subscription =
      AccessibilityInfo.addEventListener(
        'reduceMotionChanged',
        setReduceMotion
      );

    return () => {
      active = false;

      subscription.remove();
    };
  }, []);

  // ========================================
  // SCAN ANIMATION
  // ========================================

  useEffect(() => {
    scanProgress.setValue(0);

    if (
      !isAnalyzing ||
      reduceMotion
    ) {
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(scanProgress, {
          toValue: 1,
          duration: 1800,

          easing:
            Easing.inOut(Easing.sin),

          useNativeDriver: true,

          isInteraction: false,
        }),

        Animated.timing(scanProgress, {
          toValue: 0,
          duration: 1800,

          easing:
            Easing.inOut(Easing.sin),

          useNativeDriver: true,

          isInteraction: false,
        }),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [
    isAnalyzing,
    reduceMotion,
    scanProgress,
  ]);

  const scanY =
    scanProgress.interpolate({
      inputRange: [0, 1],

      outputRange: [
        0,

        Math.max(
          0,
          frameHeight - 24
        ),
      ],
    });

  // ========================================
  // CAMERA
  // ========================================

  const takePhoto = async () => {
    if (picking || isAnalyzing) return;

    setPicking(true);

    try {
      if (Platform.OS !== 'web') {
        const permission =
          await ImagePicker
            .requestCameraPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            copy.permission,
            copy.cameraPermission
          );

          return;
        }
      }

      const result =
        await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],

          allowsEditing: false,

          quality: 0.9,
        });

      if (
        !result.canceled &&
        result.assets[0]
      ) {
        setPhoto(result.assets[0]);
      }
    } catch {
      Alert.alert(
        'Govi Saviya AI',
        copy.error
      );
    } finally {
      setPicking(false);
    }
  };

  // ========================================
  // GALLERY
  // ========================================

  const pickFromGallery = async () => {
    if (picking || isAnalyzing) return;

    setPicking(true);

    try {
      if (Platform.OS !== 'web') {
        const permission =
          await ImagePicker
            .requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            copy.permission,
            copy.galleryPermission
          );

          return;
        }
      }

      const result =
        await ImagePicker
          .launchImageLibraryAsync({
            mediaTypes: ['images'],

            allowsEditing: false,

            quality: 0.9,
          });

      if (
        !result.canceled &&
        result.assets[0]
      ) {
        setPhoto(result.assets[0]);
      }
    } catch {
      Alert.alert(
        'Govi Saviya AI',
        copy.error
      );
    } finally {
      setPicking(false);
    }
  };

  // Send the original photo to FastAPI while the scan animation runs.
  const analyzeLeaf = async () => {
    if (!photo || picking || isAnalyzing || requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    setIsAnalyzing(true);
    try {
      const result = await assessLeaf(photo, controller.signal);
      if (controller.signal.aborted || requestRef.current !== controller) return;
      const resultId = storeDetectionResult(result);
      router.push({ pathname: '/disease-result', params: { resultId } });
    } catch (error) {
      if (controller.signal.aborted || requestRef.current !== controller) return;
      const code = error instanceof DetectionError ? error.code : 'network';
      const messages = REQUEST_ERRORS[language] ?? REQUEST_ERRORS.en;
      Alert.alert('Govi Saviya AI', messages[code]);
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setIsAnalyzing(false);
      }
    }
  };

  const steps: {
    title: string;
    icon: IconName;
  }[] = [
    {
      title: copy.photo,
      icon: 'camera-outline',
    },

    {
      title: copy.analyze,
      icon: 'scan-outline',
    },

    {
      title: copy.result,
      icon: 'document-text-outline',
    },
  ];

  const currentStep =
    isAnalyzing ? 1 : 0;

  const disabled =
    picking || isAnalyzing;

  // ========================================
  // SCREEN
  // ========================================

  return (
    <SafeAreaView style={s.screen}>
      <StatusBar
        style={dark ? 'light' : 'dark'}
      />

      {/* HEADER */}

      <View style={s.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.back}

          onPress={() => {
            cancelAnalysis();

            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }}

          style={s.headerButton}
        >
          <Ionicons
            name="arrow-back"
            size={23}
            color={C.primary}
          />
        </Pressable>

        <Text style={s.headerTitle}>
          {copy.title}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.theme}

          onPress={toggleTheme}

          style={s.headerButton}
        >
          <Ionicons
            name={
              dark
                ? 'sunny-outline'
                : 'moon-outline'
            }
            size={21}
            color={C.primary}
          />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}

        contentContainerStyle={
          s.content
        }
      >
        {/* STEP INDICATOR */}

        <View style={s.stepper}>
          {steps.map((step, index) => {
            const active =
              index === currentStep;

            const completed =
              index < currentStep;

            return (
              <React.Fragment key={index}>
                {index > 0 && (
                  <View style={s.stepLine} />
                )}

                <View style={s.step}>
                  <View
                    style={[
                      s.stepCircle,

                      (active || completed) &&
                      s.stepActive,
                    ]}
                  >
                    <Ionicons
                      name={
                        completed
                          ? 'checkmark'
                          : step.icon
                      }

                      size={19}

                      color={
                        active || completed
                          ? '#FFFFFF'
                          : C.primary
                      }
                    />
                  </View>

                  <Text
                    style={[
                      s.stepText,

                      active && {
                        color: C.primary,
                        fontWeight: '800',
                      },
                    ]}
                  >
                    {step.title}
                  </Text>
                </View>
              </React.Fragment>
            );
          })}
        </View>

        {/* INTRODUCTION */}

        <View style={s.titleArea}>
          <Text style={s.heading}>
            {copy.heading}
          </Text>

          <Text style={s.description}>
            {copy.description}
          </Text>
        </View>

        {/* IMAGE PREVIEW */}

        <View style={s.preview}>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}

              resizeMode="contain"

              style={s.previewImage}
            />
          ) : (
            <Pressable
              accessibilityRole="button"

              onPress={pickFromGallery}

              disabled={disabled}

              style={s.placeholder}
            >
              <View style={s.placeholderIcon}>
                <Ionicons
                  name="scan-outline"
                  size={52}
                  color={C.primary}
                />
              </View>

              <Text style={s.placeholderTitle}>
                {copy.addPhoto}
              </Text>

              <Text style={s.placeholderText}>
                {copy.addDescription}
              </Text>
            </Pressable>
          )}

          {/* FOUR SCANNER CORNERS */}

          {imageUri && (
            <View
              pointerEvents="none"

              onLayout={event => {
                setFrameHeight(
                  event.nativeEvent.layout.height
                );
              }}

              style={s.scanFrame}
            >
              <View
                style={[
                  s.corner,
                  s.topLeft,
                ]}
              />

              <View
                style={[
                  s.corner,
                  s.topRight,
                ]}
              />

              <View
                style={[
                  s.corner,
                  s.bottomLeft,
                ]}
              />

              <View
                style={[
                  s.corner,
                  s.bottomRight,
                ]}
              />

              {isAnalyzing &&
                !reduceMotion && (
                  <Animated.View
                    style={[
                      s.scanBeam,

                      {
                        transform: [
                          {
                            translateY: scanY,
                          },
                        ],
                      },
                    ]}
                  >
                    <View
                      style={s.outerGlow}
                    />

                    <View
                      style={s.innerGlow}
                    />

                    <View
                      style={s.beamCore}
                    />
                  </Animated.View>
                )}
            </View>
          )}
        </View>

        {/* IMAGE SELECTION BUTTONS */}

        <View style={s.photoActions}>
          <Pressable
            accessibilityRole="button"

            disabled={disabled}

            onPress={takePhoto}

            style={({ pressed }) => [
              s.photoButton,

              (
                pressed ||
                disabled
              ) && {
                opacity: 0.7,
              },
            ]}
          >
            <View style={s.actionIcon}>
              <Ionicons
                name="camera-outline"
                size={25}
                color={C.primary}
              />
            </View>

            <Text style={s.photoButtonText}>
              {copy.camera}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"

            disabled={disabled}

            onPress={pickFromGallery}

            style={({ pressed }) => [
              s.photoButton,

              (
                pressed ||
                disabled
              ) && {
                opacity: 0.7,
              },
            ]}
          >
            <View style={s.actionIcon}>
              <Ionicons
                name="images-outline"
                size={25}
                color={C.primary}
              />
            </View>

            <Text style={s.photoButtonText}>
              {copy.gallery}
            </Text>
          </Pressable>
        </View>

        {/* ANALYSIS STATUS */}

        {isAnalyzing ? (
          <View style={s.analyzingCard}>
            <ActivityIndicator
              size="small"
              color={C.primary}
            />

            <View style={s.flex}>
              <Text style={s.analyzingTitle}>
                {copy.scanning}
              </Text>

              <Text style={s.demoText}>
                {copy.demo}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"

              accessibilityLabel={copy.cancel}

              onPress={cancelAnalysis}
            >
              <Ionicons
                name="close-circle-outline"
                size={25}
                color={C.primary}
              />
            </Pressable>
          </View>
        ) : (
          <View style={s.tipsCard}>
            <View style={s.tipsHeading}>
              <Ionicons
                name="bulb-outline"
                size={22}
                color="#CB9B32"
              />

              <Text style={s.tipsTitle}>
                {copy.tips}
              </Text>
            </View>

            {[
              copy.tip1,
              copy.tip2,
              copy.tip3,
            ].map((tip, index) => (
              <View
                key={index}

                style={s.tipRow}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={17}
                  color={C.primary}
                />

                <Text style={s.tipText}>
                  {tip}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* ASSESSMENT INFORMATION */}

        <View style={s.demoNotice}>
          <Ionicons
            name="information-circle-outline"
            size={17}
            color={C.muted}
          />

          <Text style={s.demoText}>
            {copy.demo}
          </Text>
        </View>
      </ScrollView>

      {/* FIXED BOTTOM BUTTON */}

      <View style={s.bottomBar}>
        <Pressable
          accessibilityRole="button"

          accessibilityState={{
            disabled:
              !imageUri ||
              disabled,

            busy: isAnalyzing,
          }}

          disabled={
            !imageUri ||
            disabled
          }

          onPress={analyzeLeaf}

          style={[
            s.analyzeButton,

            (
              !imageUri ||
              disabled
            ) && s.disabledButton,
          ]}
        >
          {isAnalyzing ? (
            <ActivityIndicator
              color="#FFFFFF"
            />
          ) : (
            <Ionicons
              name="scan-outline"
              size={22}
              color="#FFFFFF"
            />
          )}

          <Text style={s.analyzeText}>
            {isAnalyzing
              ? copy.scanning
              : copy.analyzeLeaf}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// ========================================
// STYLES
// ========================================

const createStyles = (
  C: typeof LIGHT
) => StyleSheet.create({
  flex: {
    flex: 1,
  },

  screen: {
    flex: 1,
    backgroundColor: C.background,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: C.border,
    gap: 11,
  },

  headerButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: C.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitle: {
    flex: 1,
    color: C.text,
    fontSize: 18,
    fontWeight: '800',
  },

  content: {
    paddingHorizontal: 13,
    paddingTop: 17,
    paddingBottom: 20,
    gap: 16,
  },

  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },

  step: {
    alignItems: 'center',
    minWidth: 72,
    gap: 6,
  },

  stepCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  stepActive: {
    backgroundColor: C.button,
  },

  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: C.border,
    marginBottom: 20,
  },

  stepText: {
    color: C.muted,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },

  titleArea: {
    gap: 5,
  },

  heading: {
    color: C.text,
    fontSize: 22,
    fontWeight: '800',
  },

  description: {
    color: C.muted,
    fontSize: 13,
    lineHeight: 20,
  },

  preview: {
    height: 290,
    backgroundColor: C.primaryLight,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 19,
    overflow: 'hidden',
  },

  previewImage: {
    width: '100%',
    height: '100%',
    backgroundColor: C.primaryLight,
  },

  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
    gap: 10,
  },

  placeholderIcon: {
    width: 95,
    height: 95,
    borderRadius: 25,
    backgroundColor: C.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },

  placeholderTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
  },

  placeholderText: {
    color: C.muted,
    fontSize: 12,
    textAlign: 'center',
  },

  scanFrame: {
    ...StyleSheet.absoluteFill,
    margin: 16,
    overflow: 'hidden',
  },

  corner: {
    position: 'absolute',
    width: 31,
    height: 31,
    borderColor: '#E1FFD5',
    zIndex: 2,
  },

  topLeft: {
    top: 0,
    left: 0,
    borderLeftWidth: 2.5,
    borderTopWidth: 2.5,
    borderTopLeftRadius: 10,
  },

  topRight: {
    top: 0,
    right: 0,
    borderRightWidth: 2.5,
    borderTopWidth: 2.5,
    borderTopRightRadius: 10,
  },

  bottomLeft: {
    bottom: 0,
    left: 0,
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    borderBottomLeftRadius: 10,
  },

  bottomRight: {
    bottom: 0,
    right: 0,
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
    borderBottomRightRadius: 10,
  },

  scanBeam: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },

  outerGlow: {
    position: 'absolute',
    width: '100%',
    height: 24,
    backgroundColor:
      'rgba(122,255,137,0.09)',
  },

  innerGlow: {
    position: 'absolute',
    width: '100%',
    height: 10,
    backgroundColor:
      'rgba(122,255,137,0.25)',
  },

  beamCore: {
    width: '100%',
    height: 2.5,
    borderRadius: 3,
    backgroundColor: '#D9FFD0',
    shadowColor: '#81FF8E',
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 3,
  },

  photoActions: {
    flexDirection: 'row',
    gap: 12,
  },

  photoButton: {
    flex: 1,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 15,
    minHeight: 83,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    gap: 7,
  },

  actionIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: C.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  photoButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: C.text,
  },

  tipsCard: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 15,
    padding: 14,
    gap: 11,
  },

  tipsHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },

  tipsTitle: {
    flex: 1,
    color: C.text,
    fontSize: 14,
    fontWeight: '800',
  },

  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  tipText: {
    flex: 1,
    color: C.muted,
    fontSize: 12,
    lineHeight: 18,
  },

  analyzingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.primaryLight,
    padding: 14,
    borderRadius: 14,
    gap: 12,
  },

  analyzingTitle: {
    color: C.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 5,
  },

  demoNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 2,
  },

  demoText: {
    flex: 1,
    color: C.muted,
    fontSize: 11,
    lineHeight: 17,
  },

  bottomBar: {
    backgroundColor: C.surface,
    borderTopWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },

  analyzeButton: {
    minHeight: 53,
    backgroundColor: C.button,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },

  disabledButton: {
    opacity: 0.55,
  },

  analyzeText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
    textAlign: 'center',
  },
});