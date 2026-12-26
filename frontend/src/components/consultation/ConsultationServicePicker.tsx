import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import Ionicons from '@expo/vector-icons/Ionicons';

import { useAppTheme } from '@/context/ThemeContext';

import {
  useConsultationCopy,
} from './consultationCopy';

// ==========================================
// EXISTING DASHBOARD GRAPHICS
// ==========================================

const SERVICE_ART = require(
  '../../assets/dashboard/service-icons.png'
);

// ==========================================
// TYPES
// ==========================================

export type ConsultationService =
  | 'remote'
  | 'field';

type Props = {
  onSelect: (
    service: ConsultationService
  ) => void;
};

// ==========================================
// SIMPLE FARMER-FRIENDLY TRANSLATIONS
// ==========================================

const COPY = {
  heading: [
    "We're here to help you",
    'අපි ඔබට උදව් කරන්න සූදානම්',
    'உங்களுக்கு உதவ நாங்கள் இருக்கிறோம்',
  ],

  subtitle: [
    'How would you like to get help with your paddy field?',
    'ඔබේ කුඹුරට උදව් ලබා ගැනීමට කැමති කොහොමද?',
    'உங்கள் நெல் வயலுக்கு எப்படி உதவி பெற விரும்புகிறீர்கள்?',
  ],

  choose: [
    'Which one should I choose?',
    'මා තෝරාගත යුත්තේ කුමක්ද?',
    'எதைத் தேர்வு செய்வது?',
  ],

  remoteQuestion: [
    'Have a question or a photo?',
    'ප්‍රශ්නයක් හෝ ඡායාරූපයක් තිබෙනවාද?',
    'கேள்வி அல்லது புகைப்படம் உள்ளதா?',
  ],

  remoteAnswer: [
    'Chat with an available volunteer. Send crop photos, text messages or voice messages from wherever you are.',
    'සිටින තැන සිටම උපදේශකයෙකු සමඟ කතාබහ කරන්න. වගාවේ ඡායාරූප, පණිවිඩ හෝ හඬ පණිවිඩ යවන්න.',
    'இருக்கும் இடத்திலிருந்தே கிடைக்கக்கூடிய ஆலோசகருடன் உரையாடுங்கள். புகைப்படங்கள், உரை மற்றும் குரல் செய்திகளை அனுப்புங்கள்.',
  ],

  fieldQuestion: [
    'Need someone to inspect your field?',
    'කුඹුරට පැමිණ පරීක්ෂා කිරීමට කෙනෙක් අවශ්‍යද?',
    'உங்கள் வயலை நேரில் பார்வையிட ஒருவர் தேவையா?',
  ],

  fieldAnswer: [
    'Choose a suitable agricultural specialist and arrange a date for them to visit your field.',
    'සුදුසු කෘෂිකාර්මික උපදේශකයෙකු තෝරාගෙන කුඹුරට පැමිණීමට දිනයක් වෙන් කරගන්න.',
    'பொருத்தமான விவசாய நிபுணரைத் தேர்ந்தெடுத்து வயலுக்கு வருவதற்கான நாளை முன்பதிவு செய்யுங்கள்.',
  ],

  feeNotice: [
    'The visit fee will be confirmed before your appointment.',
    'හමුව තහවුරු කිරීමට පෙර පැමිණීමේ ගාස්තුව දැනුම් දෙනු ඇත.',
    'முன்பதிவை உறுதிப்படுத்துவதற்கு முன் வருகைக் கட்டணம் தெரிவிக்கப்படும்.',
  ],

  cancel: [
    'Cancel',
    'අවලංගු කරන්න',
    'ரத்துசெய்',
  ],
} as const;

// ==========================================
// SERVICE DETAILS
// ==========================================

const SERVICES = {
  remote: {
    title: [
      'Chat on my phone',
      'දුරකථනයෙන් උපදෙස්',
      'கைப்பேசியில் ஆலோசனை',
    ],

    description: [
      'Chat, photos and voice messages',
      'කතාබහ, ඡායාරූප සහ හඬ පණිවිඩ',
      'உரையாடல், படங்கள் மற்றும் குரல் செய்திகள்',
    ],

    fee: [
      'Free',
      'නොමිලේ',
      'இலவசம்',
    ],

    opening: [
      'Opening chat...',
      'කතාබහ විවෘත කරමින්...',
      'உரையாடல் திறக்கப்படுகிறது...',
    ],
  },

  field: {
    title: [
      'Visit my field',
      'කුඹුරට ගෙන්වන්න',
      'வயலுக்கு வரவழைக்கவும்',
    ],

    description: [
      'Arrange a visit to your field',
      'කුඹුරට පැමිණ පරීක්ෂා කිරීම',
      'வயலுக்கு நேரடி வருகை',
    ],

    fee: [
      'Visit Fee',
      'පැමිණීමේ ගාස්තුව',
      'வருகைக் கட்டணம்',
    ],

    opening: [
      'Opening field visit booking...',
      'ක්ෂේත්‍ර හමුව විවෘත කරමින්...',
      'வயல் வருகை முன்பதிவு திறக்கப்படுகிறது...',
    ],
  },
} as const;

// ==========================================
// ANIMATION DURATION
// ==========================================

const TRANSITION_MS = 1100;

// ==========================================
// ORIGINAL 3D DASHBOARD GRAPHIC
// ==========================================

export function ConsultationGraphic({
  service,
  size = 110,
}: {
  service: ConsultationService;
  size?: number;
}) {
  const field = service === 'field';

  // 8  = Agricultural advisor
  // 11 = Online support officer

  const index = field ? 8 : 11;

  const artworkSize = size * 0.88;

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,

        borderRadius: size / 2,

        backgroundColor: '#E6E9D9',

        alignItems: 'center',
        justifyContent: 'center',

        overflow: 'hidden',

        flexShrink: 0,

        borderWidth: 2,

        borderColor: '#FFFFFF',
      }}
    >
      <View
        style={{
          width: artworkSize,
          height: artworkSize,

          borderRadius:
            artworkSize * 0.24,

          overflow: 'hidden',
        }}
      >
        <Image
          source={SERVICE_ART}
          resizeMode="stretch"
          fadeDuration={0}
          style={{
            position: 'absolute',

            width: artworkSize * 4,

            height: artworkSize * 3,

            left:
              -(index % 4) *
              artworkSize,

            top:
              -Math.floor(index / 4) *
              artworkSize,
          }}
        />
      </View>
    </View>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function ConsultationServicePicker({
  onSelect,
}: Props) {
  const {
    colors: C,
    dark,
  } = useAppTheme();

  const tr = useConsultationCopy();

  const { width } =
    useWindowDimensions();

  const graphicSize = Math.min(
    124,
    Math.max(80, width * 0.28)
  );

  // ========================================
  // STATE
  // ========================================

  const [pending, setPending] =
    useState<ConsultationService | null>(
      null
    );

  const [
    reduceMotion,
    setReduceMotion,
  ] = useState<boolean | null>(null);

  const motion = useRef(
    new Animated.Value(0)
  ).current;

  const locked = useRef(false);

  const delivered = useRef(false);

  const selectRef = useRef(onSelect);

  selectRef.current = onSelect;

  // ========================================
  // ACCESSIBILITY
  // ========================================

  useEffect(() => {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia ===
        'function'
    ) {
      const preference =
        window.matchMedia(
          '(prefers-reduced-motion: reduce)'
        );

      setReduceMotion(
        preference.matches
      );

      const listener = (
        event: MediaQueryListEvent
      ) => {
        setReduceMotion(
          event.matches
        );
      };

      preference.addEventListener?.(
        'change',
        listener
      );

      return () => {
        preference.removeEventListener?.(
          'change',
          listener
        );
      };
    }

    let active = true;

    if (
      typeof AccessibilityInfo
        .isReduceMotionEnabled !==
      'function'
    ) {
      setReduceMotion(true);

      return;
    }

    AccessibilityInfo
      .isReduceMotionEnabled()
      .then(value => {
        if (active) {
          setReduceMotion(value);
        }
      })
      .catch(() => {
        if (active) {
          setReduceMotion(true);
        }
      });

    const subscription =
      typeof AccessibilityInfo
        .addEventListener === 'function'
        ? AccessibilityInfo.addEventListener(
            'reduceMotionChanged',
            setReduceMotion
          )
        : undefined;

    return () => {
      active = false;

      subscription?.remove();
    };
  }, []);

  // ========================================
  // SERVICE LOADING ANIMATION
  // ========================================

  useEffect(() => {
    if (
      !pending ||
      reduceMotion === null
    ) {
      return;
    }

    function complete() {
      if (
        !pending ||
        !locked.current ||
        delivered.current
      ) {
        return;
      }

      delivered.current = true;

      selectRef.current(pending);
    }

    if (reduceMotion) {
      complete();

      return;
    }

    motion.setValue(0);

    const animation = Animated.timing(
      motion,
      {
        toValue: 1,

        duration: TRANSITION_MS,

        easing: Easing.out(
          Easing.cubic
        ),

        useNativeDriver:
          Platform.OS !== 'web',
      }
    );

    animation.start(({ finished }) => {
      if (finished) {
        complete();
      }
    });

    return () => {
      animation.stop();
    };
  }, [
    pending,
    reduceMotion,
    motion,
  ]);

  // ========================================
  // NAVIGATION
  // ========================================

  function open(
    service: ConsultationService
  ) {
    if (locked.current) {
      return;
    }

    locked.current = true;

    delivered.current = false;

    motion.setValue(0);

    setPending(service);
  }

  function cancel() {
    locked.current = false;

    delivered.current = false;

    motion.stopAnimation();

    motion.setValue(0);

    setPending(null);
  }

  // ========================================
  // LOADING SCREEN
  // ========================================

  if (pending) {
    return (
      <View
        style={[
          styles.loadingContainer,
          {
            backgroundColor:
              C.header,
          },
        ]}
      >
        <Animated.View
          style={{
            opacity:
              motion.interpolate({
                inputRange: [
                  0,
                  0.3,
                  1,
                ],

                outputRange: [
                  0.5,
                  1,
                  1,
                ],
              }),

            transform: [
              {
                scale:
                  motion.interpolate({
                    inputRange: [
                      0,
                      0.6,
                      1,
                    ],

                    outputRange: [
                      0.75,
                      1.06,
                      1,
                    ],
                  }),
              },
            ],
          }}
        >
          <ConsultationGraphic
            service={pending}
            size={130}
          />
        </Animated.View>

        <Text
          accessibilityLiveRegion="polite"
          style={[
            styles.loadingTitle,
            {
              color: C.onHeader,
            },
          ]}
        >
          {tr(
            SERVICES[pending].opening
          )}
        </Text>

        <View style={styles.loadingTrack}>
          <Animated.View
            style={[
              styles.loadingBeam,
              {
                transform: [
                  {
                    translateX:
                      motion.interpolate({
                        inputRange: [
                          0,
                          1,
                        ],

                        outputRange: [
                          -60,
                          150,
                        ],
                      }),
                  },
                ],
              },
            ]}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={cancel}
          style={styles.cancelButton}
        >
          <Text
            style={[
              styles.cancelText,
              {
                color: C.onHeader,
              },
            ]}
          >
            {tr(COPY.cancel)}
          </Text>
        </Pressable>
      </View>
    );
  }

  // ========================================
  // MAIN DESIGN
  // ========================================

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor:
            C.background,
        },
      ]}
    >
      {/* ==================================
          GREEN SERVICE AREA
      ================================== */}

      <View
        style={[
          styles.hero,
          {
            backgroundColor:
              C.header,
          },
        ]}
      >
        {/* Decorative shapes */}

        <View
          pointerEvents="none"
          style={styles.decorationOne}
        />

        <View
          pointerEvents="none"
          style={styles.decorationTwo}
        />

        <View
          pointerEvents="none"
          style={styles.decorationThree}
        />

        {/* Welcome section */}

        <View style={styles.welcome}>
          <View
            style={
              styles.welcomeIcon
            }
          >
            <Ionicons
              name="leaf-outline"
              size={30}
              color="#D5E9B7"
            />
          </View>

          <Text
            style={[
              styles.heroTitle,
              {
                color: C.onHeader,
              },
            ]}
          >
            {tr(COPY.heading)}
          </Text>

          <Text
            style={[
              styles.heroSubtitle,
              {
                color: C.onHeader,
              },
            ]}
          >
            {tr(COPY.subtitle)}
          </Text>
        </View>

        {/* ==================================
            TWO CIRCULAR SHORTCUTS
        ================================== */}

        <View
          style={styles.serviceRow}
        >
          {(
            [
              'remote',
              'field',
            ] as const
          ).map(service => {
            const item =
              SERVICES[service];

            const field =
              service === 'field';

            return (
              <Pressable
                key={service}
                accessibilityRole="button"
                accessibilityLabel={
                  tr(item.title) +
                  '. ' +
                  tr(item.fee)
                }
                accessibilityHint={tr(
                  item.description
                )}
                onPress={() =>
                  open(service)
                }
                style={({ pressed }) => [
                  styles.serviceOption,
                  {
                    opacity:
                      pressed ? 0.78 : 1,

                    transform: [
                      {
                        scale:
                          pressed
                            ? 0.95
                            : 1,
                      },
                    ],
                  },
                ]}
              >
                {/* Existing dashboard graphic */}

                <View
                  style={
                    styles.graphicShadow
                  }
                >
                  <ConsultationGraphic
                    service={service}
                    size={graphicSize}
                  />
                </View>

                {/* Simple action title */}

                <Text
                  style={[
                    styles.serviceTitle,
                    {
                      color:
                        C.onHeader,
                    },
                  ]}
                >
                  {tr(item.title)}
                </Text>

                {/* Short explanation */}

                <Text
                  style={[
                    styles.serviceDescription,
                    {
                      color:
                        C.onHeader,
                    },
                  ]}
                >
                  {tr(item.description)}
                </Text>

                {/* Free or visit fee */}

                <View
                  style={[
                    styles.feeBadge,
                    {
                      backgroundColor:
                        field
                          ? '#F9E5B8'
                          : '#DBEFD4',
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      field
                        ? 'wallet-outline'
                        : 'checkmark-circle'
                    }
                    size={15}
                    color={
                      field
                        ? '#805A17'
                        : '#1C6738'
                    }
                  />

                  <Text
                    style={[
                      styles.feeText,
                      {
                        color:
                          field
                            ? '#805A17'
                            : '#1C6738',
                      },
                    ]}
                  >
                    {tr(item.fee)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ==================================
          FARMER DECISION GUIDE
      ================================== */}

      <View style={styles.guide}>

        <Text
          style={[
            styles.guideTitle,
            {
              color: C.text,
            },
          ]}
        >
          {tr(COPY.choose)}
        </Text>

        {/* Online assistance explanation */}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            tr(COPY.remoteQuestion) +
            '. ' +
            tr(COPY.remoteAnswer)
          }
          onPress={() => open('remote')}
          style={({ pressed }) => [
            styles.helpRow,
            {
              opacity:
                pressed ? 0.7 : 1,
            },
          ]}
        >
          <View
            style={[
              styles.helpIcon,
              {
                backgroundColor:
                  dark
                    ? '#304C37'
                    : '#DFEFDC',
              },
            ]}
          >
            <Ionicons
              name="chatbubbles-outline"
              size={24}
              color={C.primary}
            />
          </View>

          <View style={styles.helpContent}>
            <Text
              style={[
                styles.helpTitle,
                {
                  color: C.text,
                },
              ]}
            >
              {tr(COPY.remoteQuestion)}
            </Text>

            <Text
              style={[
                styles.helpDescription,
                {
                  color:
                    C.textSecondary,
                },
              ]}
            >
              {tr(COPY.remoteAnswer)}
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={18}
            color={C.textSecondary}
          />
        </Pressable>

        <View
          style={[
            styles.divider,
            {
              backgroundColor:
                C.border,
            },
          ]}
        />

        {/* Physical field visit explanation */}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            tr(COPY.fieldQuestion) +
            '. ' +
            tr(COPY.fieldAnswer)
          }
          onPress={() => open('field')}
          style={({ pressed }) => [
            styles.helpRow,
            {
              opacity:
                pressed ? 0.7 : 1,
            },
          ]}
        >
          <View
            style={[
              styles.helpIcon,
              {
                backgroundColor:
                  dark
                    ? '#4B4029'
                    : '#FAEBCF',
              },
            ]}
          >
            <Ionicons
              name="location-outline"
              size={25}
              color={
                dark
                  ? '#E5C477'
                  : '#9A711D'
              }
            />
          </View>

          <View style={styles.helpContent}>
            <Text
              style={[
                styles.helpTitle,
                {
                  color: C.text,
                },
              ]}
            >
              {tr(COPY.fieldQuestion)}
            </Text>

            <Text
              style={[
                styles.helpDescription,
                {
                  color:
                    C.textSecondary,
                },
              ]}
            >
              {tr(COPY.fieldAnswer)}
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={18}
            color={C.textSecondary}
          />
        </Pressable>

        {/* Visit fee notice */}

        <View
          style={[
            styles.notice,
            {
              backgroundColor:
                C.surface,

              borderColor:
                C.border,
            },
          ]}
        >
          <Ionicons
            name="information-circle-outline"
            size={20}
            color={C.primary}
          />

          <Text
            style={[
              styles.noticeText,
              {
                color:
                  C.textSecondary,
              },
            ]}
          >
            {tr(COPY.feeNotice)}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },

  // Green service section

  hero: {
    width: '100%',

    overflow: 'hidden',

    borderRadius: 20,

    paddingTop: 28,

    paddingBottom: 26,

    paddingHorizontal: 12,
  },

  // Background decorations

  decorationOne: {
    position: 'absolute',

    width: 280,

    height: 280,

    borderRadius: 140,

    borderWidth: 1,

    borderColor:
      'rgba(255,255,255,0.10)',

    top: -120,

    left: -140,
  },

  decorationTwo: {
    position: 'absolute',

    width: 320,

    height: 320,

    borderRadius: 160,

    borderWidth: 1,

    borderColor:
      'rgba(255,255,255,0.10)',

    right: -220,

    bottom: -80,
  },

  decorationThree: {
    position: 'absolute',

    width: 190,

    height: 190,

    borderRadius: 95,

    backgroundColor:
      'rgba(255,255,255,0.035)',

    top: -100,

    right: -60,
  },

  // Welcome section

  welcome: {
    alignItems: 'center',

    paddingHorizontal: 15,

    gap: 10,

    marginBottom: 28,
  },

  welcomeIcon: {
    width: 62,

    height: 62,

    borderRadius: 31,

    backgroundColor:
      'rgba(255,255,255,0.1)',

    alignItems: 'center',

    justifyContent: 'center',
  },

  heroTitle: {
    fontSize: 23,

    fontWeight: '800',

    lineHeight: 32,

    textAlign: 'center',
  },

  heroSubtitle: {
    fontSize: 14,

    lineHeight: 23,

    textAlign: 'center',

    opacity: 0.85,
  },

  // Service options

  serviceRow: {
    flexDirection: 'row',

    justifyContent: 'space-evenly',

    alignItems: 'flex-start',

    gap: 8,
  },

  serviceOption: {
    flex: 1,

    minWidth: 0,

    alignItems: 'center',

    paddingHorizontal: 3,

    gap: 10,
  },

  graphicShadow: {
    borderRadius: 70,

    elevation: 5,

    shadowColor: '#000000',

    shadowOpacity: 0.18,

    shadowRadius: 8,

    shadowOffset: {
      width: 0,
      height: 5,
    },
  },

  serviceTitle: {
    fontSize: 16,

    fontWeight: '700',

    lineHeight: 24,

    textAlign: 'center',

    minHeight: 48,
  },

  serviceDescription: {
    fontSize: 12,

    lineHeight: 20,

    textAlign: 'center',

    opacity: 0.9,

    minHeight: 40,
  },

  // Service fees

  feeBadge: {
    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: 5,

    paddingHorizontal: 11,

    paddingVertical: 7,

    borderRadius: 22,

    maxWidth: '100%',
  },

  feeText: {
    fontSize: 11,

    fontWeight: '800',

    lineHeight: 17,

    flexShrink: 1,

    textAlign: 'center',
  },

  // Decision guide

  guide: {
    paddingHorizontal: 4,

    paddingTop: 24,

    paddingBottom: 22,

    gap: 16,
  },

  guideTitle: {
    fontSize: 19,

    fontWeight: '800',

    lineHeight: 28,
  },

  helpRow: {
    flexDirection: 'row',

    alignItems: 'flex-start',

    gap: 12,

    paddingVertical: 5,
  },

  helpIcon: {
    width: 47,

    height: 47,

    borderRadius: 14,

    alignItems: 'center',

    justifyContent: 'center',
  },

  helpContent: {
    flex: 1,

    gap: 6,
  },

  helpTitle: {
    fontSize: 15,

    fontWeight: '700',

    lineHeight: 23,
  },

  helpDescription: {
    fontSize: 13,

    lineHeight: 21,
  },

  divider: {
    height:
      StyleSheet.hairlineWidth,

    marginLeft: 59,
  },

  // Fee information

  notice: {
    flexDirection: 'row',

    alignItems: 'flex-start',

    padding: 14,

    gap: 10,

    borderRadius: 14,

    borderWidth: 1,
  },

  noticeText: {
    flex: 1,

    fontSize: 12,

    lineHeight: 20,
  },

  // Service transition

  loadingContainer: {
    width: '100%',

    minHeight: 370,

    borderRadius: 20,

    alignItems: 'center',

    justifyContent: 'center',

    padding: 25,

    gap: 24,
  },

  loadingTitle: {
    fontSize: 17,

    fontWeight: '700',

    textAlign: 'center',

    lineHeight: 26,
  },

  loadingTrack: {
    width: 150,

    height: 4,

    borderRadius: 2,

    overflow: 'hidden',

    backgroundColor:
      'rgba(255,255,255,0.20)',
  },

  loadingBeam: {
    width: 60,

    height: 4,

    borderRadius: 2,

    backgroundColor: '#D7EAC3',
  },

  cancelButton: {
    paddingHorizontal: 20,

    paddingVertical: 12,
  },

  cancelText: {
    fontSize: 14,

    fontWeight: '600',
  },
});