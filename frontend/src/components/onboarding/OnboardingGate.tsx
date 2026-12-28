import React, {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import AsyncStorage from
  '@react-native-async-storage/async-storage';

import Ionicons from
  '@expo/vector-icons/Ionicons';

import { StatusBar } from 'expo-status-bar';

import * as SplashScreen from
  'expo-splash-screen';

import BrandLogo from
  '@/components/BrandLogo';

import AnimatedScanFrame from
  '@/components/AnimatedScanFrame';

import type { Language } from '@/types';

// ========================================
// CONFIGURATION
// ========================================

const SPLASH_DURATION = 6000;

// During development, onboarding will
// appear on every full application restart.
//
// Change to false to test the production
// first-launch behavior.

const PREVIEW_ONBOARDING = __DEV__;

const STORAGE_KEY =
  'agrilingo:settings:onboarding-complete:v1';

const FIELD = require(
  '../../assets/onboarding/paddy-field.jpg'
);

type Stage =
  | 'splash'
  | 'language'
  | 'welcome'
  | 'complete';

type Props = {
  ready: boolean;

  language: Language;

  onLanguageChange: (
    language: Language
  ) => void | Promise<void>;

  children: ReactNode;
};

const LANGUAGES: {
  code: Language;
  name: string;
  subtitle: string;
}[] = [
  {
    code: 'en',
    name: 'English',
    subtitle: 'English',
  },

  {
    code: 'si',
    name: 'සිංහල',
    subtitle: 'Sinhala',
  },

  {
    code: 'ta',
    name: 'தமிழ்',
    subtitle: 'Tamil',
  },
];

const COPY = {
  en: {
    welcome: 'Welcome.',
    choose: 'Choose your preferred language.',
    continue: 'Continue',

    heading: 'Grow smarter.\nHarvest better.',

    description:
      'Identify paddy diseases and access trusted agricultural guidance, all in one place.',

    start: 'Get Started',

    guest: 'Continue without an account',

    loading: 'Preparing your farming companion',

    error: 'Unable to save settings. Please try again.',
  },

  si: {
    welcome: 'ආයුබෝවන්!',

    choose: 'ඔබ කැමති භාෂාව තෝරන්න.',

    continue: 'ඉදිරියට',

    heading: 'නිරෝගී වගාවක්.\nසරු අස්වැන්නක්.',

    description:
      'වී රෝග හඳුනාගෙන විශ්වාසදායක කෘෂිකාර්මික මාර්ගෝපදේශ ලබාගන්න.',

    start: 'ආරම්භ කරන්න',

    guest: 'ගිණුමක් නොමැතිව ඉදිරියට',

    loading: 'ඔබගේ යෙදුම සූදානම් වෙමින්',

    error: 'සැකසුම් සුරැකිය නොහැක. නැවත උත්සාහ කරන්න.',
  },

  ta: {
    welcome: 'வணக்கம்!',

    choose: 'உங்களுக்கு விருப்பமான மொழியைத் தேர்ந்தெடுக்கவும்.',

    continue: 'தொடரவும்',

    heading: 'சிறந்த விவசாயம்.\nசிறந்த அறுவடை.',

    description:
      'நெல் நோய்களைக் கண்டறிந்து நம்பகமான விவசாய வழிகாட்டுதலைப் பெறுங்கள்.',

    start: 'தொடங்குங்கள்',

    guest: 'கணக்கு இல்லாமல் தொடரவும்',

    loading: 'உங்கள் செயலி தயாராகிறது',

    error: 'அமைப்புகளைச் சேமிக்க முடியவில்லை.',
  },
};

// ========================================
// MAIN COMPONENT
// ========================================

export default function OnboardingGate({
  ready,
  language,
  onLanguageChange,
  children,
}: Props) {
  const dark =
    useColorScheme() === 'dark';

  const [stage, setStage] =
    useState<Stage>('splash');

  const [selected, setSelected] =
    useState<Language>(language);

  const [saved, setSaved] =
    useState<boolean | null>(null);

  const [busy, setBusy] =
    useState(false);

  const [presented, setPresented] =
    useState(false);

  const [splashFinished, setSplashFinished] =
    useState(false);

  const [reduceMotion, setReduceMotion] =
    useState(false);

  const nativeSplashHidden =
    useRef(false);

  const backgroundOpacity =
    useRef(new Animated.Value(0)).current;

  const backgroundScale =
    useRef(new Animated.Value(1.13)).current;

  const logoOpacity =
    useRef(new Animated.Value(0)).current;

  const logoScale =
    useRef(new Animated.Value(0.78)).current;

  const logoTranslate =
    useRef(new Animated.Value(24)).current;

  const loadingOpacity =
    useRef(new Animated.Value(0)).current;

  const loadingProgress =
    useRef(new Animated.Value(0)).current;

  const pageOpacity =
    useRef(new Animated.Value(0)).current;

  const pageTranslate =
    useRef(new Animated.Value(28)).current;

  const selectionScale =
    useRef(new Animated.Value(1)).current;

  const copy = COPY[selected];

  const C = {
    background: dark
      ? '#101C16'
      : '#F8F7F0',

    surface: dark
      ? '#1B2B22'
      : '#FFFFFF',

    text: dark
      ? '#EDF5EC'
      : '#163827',

    muted: dark
      ? '#B3C2B6'
      : '#64736A',

    border: dark
      ? '#35493B'
      : '#DDE4D8',

    selected: dark
      ? '#294A35'
      : '#E6EFDF',

    primary: dark
      ? '#A7D995'
      : '#175B37',

    gold: '#DDB957',

    button: '#105536',
  };

  // ========================================
  // REDUCED MOTION PREFERENCE
  // ========================================

  useEffect(() => {
    let active = true;

    AccessibilityInfo
      .isReduceMotionEnabled()
      .then((enabled) => {
        if (active) {
          setReduceMotion(enabled);
        }
      })
      .catch(() => undefined);

    const listener =
      AccessibilityInfo.addEventListener(
        'reduceMotionChanged',
        setReduceMotion
      );

    return () => {
      active = false;

      listener.remove();
    };
  }, []);

  // ========================================
  // LOAD EXISTING USER PREFERENCES
  // ========================================

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (!active) return;

        setSaved(
          PREVIEW_ONBOARDING
            ? false
            : value === 'true'
        );
      })
      .catch(() => {
        if (active) {
          setSaved(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (stage === 'splash') {
      setSelected(language);
    }
  }, [language, stage]);

  // ========================================
  // NATIVE SPLASH HANDLING
  // ========================================

  const handleNativeSplash = () => {
    if (nativeSplashHidden.current) {
      return;
    }

    nativeSplashHidden.current = true;

    SplashScreen.hideAsync()
      .catch(() => undefined)
      .finally(() => {
        setPresented(true);
      });
  };

  useEffect(() => {
    if (!presented) return;

    const timer = setTimeout(() => {
      setSplashFinished(true);
    }, reduceMotion ? 100 : SPLASH_DURATION);

    return () => clearTimeout(timer);
  }, [presented, reduceMotion]);

  // ========================================
  // CINEMATIC SPLASH ANIMATION
  // ========================================

  useEffect(() => {
    if (
      stage !== 'splash' ||
      !presented
    ) {
      return;
    }

    if (reduceMotion) {
      backgroundOpacity.setValue(1);
      backgroundScale.setValue(1);

      logoOpacity.setValue(1);
      logoScale.setValue(1);
      logoTranslate.setValue(0);

      loadingOpacity.setValue(1);

      return;
    }

    const cinematic = Animated.parallel([
      // Slow background reveal.

      Animated.timing(
        backgroundOpacity,
        {
          toValue: 1,
          duration: 1200,

          easing:
            Easing.out(Easing.cubic),

          useNativeDriver: true,
        }
      ),

      Animated.timing(
        backgroundScale,
        {
          toValue: 1,
          duration: 2800,

          easing:
            Easing.out(Easing.cubic),

          useNativeDriver: true,
        }
      ),

      // Brand logo entrance.

      Animated.sequence([
        Animated.delay(300),

        Animated.parallel([
          Animated.timing(
            logoOpacity,
            {
              toValue: 1,
              duration: 1100,

              useNativeDriver: true,
            }
          ),

          Animated.timing(
            logoScale,
            {
              toValue: 1,
              duration: 1100,

              easing:
                Easing.out(Easing.cubic),

              useNativeDriver: true,
            }
          ),

          Animated.timing(
            logoTranslate,
            {
              toValue: 0,
              duration: 1100,

              easing:
                Easing.out(Easing.cubic),

              useNativeDriver: true,
            }
          ),
        ]),
      ]),

      // Loading indicator reveal.

      Animated.sequence([
        Animated.delay(1100),

        Animated.timing(
          loadingOpacity,
          {
            toValue: 1,
            duration: 650,
            useNativeDriver: true,
          }
        ),
      ]),
    ]);

    const loader = Animated.loop(
      Animated.timing(
        loadingProgress,
        {
          toValue: 1,
          duration: 1600,

          easing:
            Easing.inOut(Easing.ease),

          useNativeDriver: true,
        }
      )
    );

    cinematic.start();

    loader.start();

    return () => {
      cinematic.stop();

      loader.stop();
    };
  }, [
    stage,
    presented,
    reduceMotion,
    backgroundOpacity,
    backgroundScale,
    logoOpacity,
    logoScale,
    logoTranslate,
    loadingOpacity,
    loadingProgress,
  ]);

  // Continue only when actual application
  // initialization is finished.

  useEffect(() => {
    if (
      !ready ||
      !splashFinished ||
      saved === null ||
      stage !== 'splash'
    ) {
      return;
    }

    setStage(
      saved ? 'complete' : 'language'
    );
  }, [
    ready,
    splashFinished,
    saved,
    stage,
  ]);

  // ========================================
  // PREMIUM PAGE TRANSITIONS
  // ========================================

  useEffect(() => {
    if (
      stage !== 'language' &&
      stage !== 'welcome'
    ) {
      return;
    }

    if (reduceMotion) {
      pageOpacity.setValue(1);

      pageTranslate.setValue(0);

      return;
    }

    pageOpacity.setValue(0);

    pageTranslate.setValue(28);

    const duration =
      stage === 'welcome'
        ? 750
        : 650;

    const transition = Animated.parallel([
      Animated.timing(pageOpacity, {
        toValue: 1,
        duration,

        easing:
          Easing.out(Easing.cubic),

        useNativeDriver: true,
      }),

      Animated.timing(pageTranslate, {
        toValue: 0,
        duration,

        easing:
          Easing.out(Easing.cubic),

        useNativeDriver: true,
      }),
    ]);

    transition.start();

    return () => transition.stop();
  }, [
    stage,
    reduceMotion,
    pageOpacity,
    pageTranslate,
  ]);

  // ========================================
  // LANGUAGE SELECTION ANIMATION
  // ========================================

  const selectLanguage = (
    next: Language
  ) => {
    setSelected(next);

    if (reduceMotion) return;

    selectionScale.stopAnimation();

    selectionScale.setValue(0.96);

    Animated.spring(
      selectionScale,
      {
        toValue: 1,

        friction: 7,

        tension: 120,

        useNativeDriver: true,
      }
    ).start();
  };

  // ========================================
  // CONTINUE AND GET STARTED
  // ========================================

  const continueLanguage = async () => {
    if (busy) return;

    setBusy(true);

    try {
      await onLanguageChange(selected);

      setStage('welcome');
    } catch {
      Alert.alert(
        'Govi Saviya AI',
        copy.error
      );
    } finally {
      setBusy(false);
    }
  };

  const getStarted = async () => {
    if (busy) return;

    setBusy(true);

    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        'true'
      );

      setStage('complete');
    } catch {
      Alert.alert(
        'Govi Saviya AI',
        copy.error
      );
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // REUSABLE PREMIUM BUTTON
  // ========================================

  const renderButton = (
    label: string,
    onPress: () => void
  ) => (
    <Pressable
      accessibilityRole="button"

      accessibilityState={{
        disabled: busy,
      }}

      disabled={busy}

      onPress={onPress}

      style={({ pressed }) => [
        styles.primaryButton,

        {
          backgroundColor: C.button,

          opacity:
            pressed || busy
              ? 0.85
              : 1,

          transform: [
            {
              scale:
                pressed && !reduceMotion
                  ? 0.98
                  : 1,
            },
          ],
        },
      ]}
    >
      {busy ? (
        <ActivityIndicator
          color="#FFFFFF"
        />
      ) : (
        <>
          <Text style={styles.buttonLabel}>
            {label}
          </Text>

          <Ionicons
            name="arrow-forward"
            color="#FFFFFF"
            size={22}
          />
        </>
      )}
    </Pressable>
  );

  // ========================================
  // SCREEN 1: CINEMATIC SPLASH
  // ========================================

  const renderSplash = () => (
  <View
    style={styles.splash}
    onLayout={handleNativeSplash}
  >
    <StatusBar style="light" />

    <Animated.View
      style={[
        StyleSheet.absoluteFill,

        {
          opacity: backgroundOpacity,

          transform: [
            {
              scale: backgroundScale,
            },
          ],
        },
      ]}
    >
      <ImageBackground
        source={FIELD}
        resizeMode="cover"
        style={styles.flex}
      >
        <View
          style={[
            StyleSheet.absoluteFill,

            {
              backgroundColor:
                'rgba(0,30,15,0.27)',
            },
          ]}
        />
      </ImageBackground>
    </Animated.View>

    <SafeAreaView
      style={{
        flex: 1,

        alignItems: 'center',

        justifyContent: 'space-between',

        paddingHorizontal: 24,

        paddingTop: 28,

        paddingBottom: 35,
      }}
    >
      {/* Branding */}

      <Animated.View
        style={{
          width: '100%',

          backgroundColor:
            'rgba(5,40,26,0.72)',

          borderRadius: 18,

          paddingHorizontal: 12,

          paddingVertical: 16,

          opacity: logoOpacity,

          transform: [
            {
              scale: logoScale,
            },
            {
              translateY: logoTranslate,
            },
          ],
        }}
      >
        <BrandLogo
          dark
          large
        />
      </Animated.View>

      {/* Animated scanning frame */}

      <View
        style={{
          flex: 1,

          width: '88%',

          maxHeight: 420,

          marginTop: 30,

          marginBottom: 35,
        }}
      >
        <AnimatedScanFrame
          active
          duration={2400}
          reduceMotion={reduceMotion}
        />
      </View>

      {/* Startup status */}

      <Animated.View
        style={{
          width: '100%',

          alignItems: 'center',

          opacity: loadingOpacity,

          gap: 15,
        }}
      >
        <View style={styles.loadingTrack}>
          <Animated.View
            style={[
              styles.loadingBar,

              {
                transform: [
                  {
                    translateX:
                      loadingProgress.interpolate({
                        inputRange: [0, 1],

                        outputRange: [
                          -65,
                          180,
                        ],
                      }),
                  },
                ],
              },
            ]}
          />
        </View>

        <Text style={styles.splashCaption}>
          {copy.loading}
        </Text>
      </Animated.View>
    </SafeAreaView>
  </View>
);
  // ========================================
  // SCREEN 2: LANGUAGE SELECTION
  // ========================================

  const renderLanguage = () => (
    <SafeAreaView
      style={[
        styles.flex,

        {
          backgroundColor: C.background,
        },
      ]}
    >
      <StatusBar
        style={dark ? 'light' : 'dark'}
      />

      <Animated.View
        style={[
          styles.flex,
          {
            opacity: pageOpacity,

            transform: [
              {
                translateY: pageTranslate,
              },
            ],
          },
        ]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            styles.pageContent
          }
        >
          <ImageBackground
            source={FIELD}
            resizeMode="cover"
            style={styles.languageHero}
          >
            <View style={styles.heroOverlay} />

            <View style={styles.heroBrand}>
              <BrandLogo dark />
            </View>
          </ImageBackground>

          <View style={styles.languageBody}>
            <View
              style={[
                styles.goldAccent,
                {
                  backgroundColor: C.gold,
                },
              ]}
            />

            <Text
              style={[
                styles.pageTitle,
                {
                  color: C.text,
                },
              ]}
            >
              {copy.welcome}
            </Text>

            <Text
              style={[
                styles.pageDescription,
                {
                  color: C.muted,
                },
              ]}
            >
              {copy.choose}
            </Text>

            <View style={styles.languageList}>
              {LANGUAGES.map((item) => {
                const active =
                  selected === item.code;

                return (
                  <Animated.View
                    key={item.code}

                    style={{
                      transform: [
                        {
                          scale: active
                            ? selectionScale
                            : 1,
                        },
                      ],
                    }}
                  >
                    <Pressable
                      accessibilityRole="radio"

                      accessibilityState={{
                        checked: active,
                      }}

                      onPress={() =>
                        selectLanguage(item.code)
                      }

                      style={[
                        styles.languageCard,

                        {
                          backgroundColor: active
                            ? C.selected
                            : C.surface,

                          borderColor: active
                            ? C.primary
                            : C.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.languageBadge,

                          {
                            backgroundColor: active
                              ? C.button
                              : C.selected,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 14,

                            fontWeight: '800',

                            color: active
                              ? '#FFFFFF'
                              : C.primary,
                          }}
                        >
                          {item.code.toUpperCase()}
                        </Text>
                      </View>

                      <View style={styles.flex}>
                        <Text
                          style={[
                            styles.languageName,

                            {
                              color: C.text,
                            },
                          ]}
                        >
                          {item.name}
                        </Text>

                        <Text
                          style={[
                            styles.languageSubtitle,

                            {
                              color: C.muted,
                            },
                          ]}
                        >
                          {item.subtitle}
                        </Text>
                      </View>

                      <Ionicons
                        name={
                          active
                            ? 'checkmark-circle'
                            : 'ellipse-outline'
                        }
                        size={24}
                        color={
                          active
                            ? C.primary
                            : C.muted
                        }
                      />
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>

            {renderButton(
              copy.continue,
              continueLanguage
            )}
          </View>
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );

  // ========================================
  // SCREEN 3: PREMIUM WELCOME
  // ========================================

  const renderWelcome = () => (
    <SafeAreaView
      style={[
        styles.flex,

        {
          backgroundColor: C.background,
        },
      ]}
    >
      <StatusBar
        style={dark ? 'light' : 'dark'}
      />

      <Animated.View
        style={[
          styles.flex,

          {
            opacity: pageOpacity,

            transform: [
              {
                translateY: pageTranslate,
              },
            ],
          },
        ]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
          }}
        >
          <ImageBackground
            source={FIELD}
            resizeMode="cover"
            style={styles.welcomeHero}
          >
            <View style={styles.welcomeShade} />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={() =>
                setStage('language')
              }
              style={styles.backButton}
            >
              <Ionicons
                name="arrow-back"
                size={23}
                color="#FFFFFF"
              />
            </Pressable>

            <View style={styles.welcomeHeroBrand}>
              <BrandLogo dark />
            </View>
          </ImageBackground>

          <View
            style={[
              styles.welcomeSheet,

              {
                backgroundColor: C.background,
                borderTopColor: C.gold,
              },
            ]}
          >
            <View
              style={[
                styles.goldAccent,

                {
                  backgroundColor: C.gold,
                },
              ]}
            />

            <Text
              style={[
                styles.welcomeHeading,

                {
                  color: C.text,
                },
              ]}
            >
              {copy.heading}
            </Text>

            <Text
              style={[
                styles.welcomeDescription,

                {
                  color: C.muted,
                },
              ]}
            >
              {copy.description}
            </Text>

            <View style={styles.flex} />

            {renderButton(
              copy.start,
              getStarted
            )}

            <View style={styles.guestRow}>
              <Ionicons
                name="shield-checkmark-outline"
                size={17}
                color={C.primary}
              />

              <Text
                style={[
                  styles.guestText,

                  {
                    color: C.muted,
                  },
                ]}
              >
                {copy.guest}
              </Text>
            </View>
          </View>
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );

  // ========================================
  // PRESERVE APPLICATION NAVIGATION
  // ========================================

  const completed =
    stage === 'complete' && ready;

  return (
    <View
      style={[
        styles.flex,

        {
          backgroundColor: C.background,
        },
      ]}
    >
      {ready && (
        <View
          style={styles.flex}

          pointerEvents={
            completed
              ? 'auto'
              : 'none'
          }

          accessibilityElementsHidden={
            !completed
          }

          importantForAccessibility={
            completed
              ? 'auto'
              : 'no-hide-descendants'
          }
        >
          {children}
        </View>
      )}

      {!completed && (
        <View
          style={styles.overlay}
          accessibilityViewIsModal
        >
          {stage === 'splash' || !ready
            ? renderSplash()
            : stage === 'language'
              ? renderLanguage()
              : renderWelcome()}
        </View>
      )}
    </View>
  );
}

// ========================================
// PREMIUM STYLE SYSTEM
// ========================================

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },

  overlay: {
    ...StyleSheet.absoluteFill,

    zIndex: 100,

    elevation: 100,
  },

  // Splash

  splash: {
    flex: 1,

    backgroundColor: '#062D1E',
  },

  splashSafeArea: {
    flex: 1,

    justifyContent: 'center',

    alignItems: 'center',

    overflow: 'hidden',
  },

  splashPhoto: {
    position: 'absolute',

    bottom: 0,

    left: 0,

    right: 0,

    height: '55%',
  },

  splashPhotoShade: {
    ...StyleSheet.absoluteFill,

    backgroundColor:
      'rgba(6,45,30,0.58)',
  },

  brandArea: {
    width: '89%',

    marginBottom: 65,
  },

  goldLineTop: {
    position: 'absolute',

    top: -140,

    left: -185,

    width: 560,

    height: 280,

    borderRadius: 280,

    borderWidth: 1,

    borderColor: '#C5A548',

    opacity: 0.6,

    transform: [
      { rotate: '-24deg' },
    ],
  },

  goldLineBottom: {
    position: 'absolute',

    bottom: -130,

    right: -190,

    width: 560,

    height: 270,

    borderRadius: 280,

    borderWidth: 1,

    borderColor: '#C5A548',

    opacity: 0.7,

    transform: [
      { rotate: '-24deg' },
    ],
  },

  splashBottom: {
    position: 'absolute',

    bottom: 60,

    alignItems: 'center',

    gap: 15,
  },

  loadingTrack: {
    height: 4,

    width: 180,

    borderRadius: 8,

    backgroundColor:
      'rgba(255,255,255,0.2)',

    overflow: 'hidden',
  },

  loadingBar: {
    height: 4,

    width: 65,

    borderRadius: 8,

    backgroundColor: '#E4BD58',
  },

  splashCaption: {
    color: '#E0E9E0',

    fontSize: 12,

    fontWeight: '500',

    textAlign: 'center',
  },

  // Language selection

  pageContent: {
    flexGrow: 1,
  },

  languageHero: {
    height: 210,

    justifyContent: 'center',

    overflow: 'hidden',
  },

  heroOverlay: {
    ...StyleSheet.absoluteFill,

    backgroundColor:
      'rgba(7,53,31,0.48)',
  },

  heroBrand: {
    paddingHorizontal: 23,
  },

  languageBody: {
    flex: 1,

    paddingHorizontal: 23,

    paddingTop: 26,

    paddingBottom: 25,
  },

  goldAccent: {
    width: 42,

    height: 4,

    borderRadius: 5,

    marginBottom: 17,
  },

  pageTitle: {
    fontSize: 32,

    lineHeight: 40,

    fontWeight: '900',

    letterSpacing: -0.8,
  },

  pageDescription: {
    fontSize: 14,

    lineHeight: 22,

    marginTop: 5,
  },

  languageList: {
    marginTop: 26,

    marginBottom: 30,

    gap: 12,
  },

  languageCard: {
    minHeight: 72,

    borderWidth: 1.2,

    borderRadius: 16,

    paddingHorizontal: 15,

    paddingVertical: 12,

    flexDirection: 'row',

    alignItems: 'center',

    gap: 13,
  },

  languageBadge: {
    width: 42,

    height: 42,

    borderRadius: 12,

    alignItems: 'center',

    justifyContent: 'center',
  },

  languageName: {
    fontSize: 18,

    fontWeight: '700',
  },

  languageSubtitle: {
    fontSize: 11,

    marginTop: 4,
  },

  // Shared buttons

  primaryButton: {
    minHeight: 56,

    borderRadius: 15,

    justifyContent: 'center',

    alignItems: 'center',

    flexDirection: 'row',

    paddingHorizontal: 20,

    paddingVertical: 15,

    gap: 12,
  },

  buttonLabel: {
    color: '#FFFFFF',

    fontSize: 16,

    fontWeight: '800',
  },

  // Welcome

  welcomeHero: {
    height: 365,

    justifyContent: 'space-between',
  },

  welcomeShade: {
    ...StyleSheet.absoluteFill,

    backgroundColor:
      'rgba(5,45,25,0.25)',
  },

  backButton: {
    width: 43,

    height: 43,

    borderRadius: 22,

    alignItems: 'center',

    justifyContent: 'center',

    margin: 17,

    backgroundColor:
      'rgba(5,40,23,0.65)',
  },

  welcomeHeroBrand: {
    marginBottom: 55,

    paddingHorizontal: 22,
  },

  welcomeSheet: {
    flex: 1,

    marginTop: -30,

    borderTopLeftRadius: 31,

    borderTopRightRadius: 31,

    borderTopWidth: 3,

    paddingHorizontal: 25,

    paddingTop: 27,

    paddingBottom: 24,
  },

  welcomeHeading: {
    fontSize: 34,

    fontWeight: '900',

    lineHeight: 43,

    letterSpacing: -0.9,
  },

  welcomeDescription: {
    fontSize: 15,

    lineHeight: 24,

    marginTop: 13,

    marginBottom: 30,
  },

  guestRow: {
    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: 7,

    marginTop: 18,
  },

  guestText: {
    fontSize: 12,

    flexShrink: 1,
  },
});