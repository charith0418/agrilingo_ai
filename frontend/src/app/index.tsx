import Ionicons from '@expo/vector-icons/Ionicons';

import { LinearGradient } from 'expo-linear-gradient';

import {
  useRouter,
  useLocalSearchParams,
  type Href,
} from 'expo-router';

import { useAccountRole } from '@/components/onboarding/AccountRoleGate';

import BottomNavigation, {
  type BottomTab,
} from '@/components/BottomNavigation';

import { StatusBar } from 'expo-status-bar';

import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  useSession,
} from '@/context/SessionContext';

import {
  useAppTheme,
} from '@/context/ThemeContext';

import {
  useTranslation,
} from '@/context/LanguageContext';

// ==========================================
// ASSETS
// ==========================================

const ART = require(
  '../assets/dashboard/service-icons.png'
);

const BANNER = require(
  '../assets/dashboard/scan-banner.png'
);

// ==========================================
// LANGUAGE CONFIGURATION
// ==========================================

type Lang = 'en' | 'si' | 'ta';

type LocalText = [string, string, string];

const languages: Lang[] = [
  'en',
  'si',
  'ta',
];

const languageNames = [
  'English',
  'සිංහල',
  'தமிழ்',
];

const languageCodes = [
  'EN',
  'සිං',
  'த',
];

type IconName =
  keyof typeof Ionicons.glyphMap;

// A dedicated graphic, outside the original 12-image sprite sheet.
const GOVERNMENT_ART = 12;

type Service = {
  id: string;

  label: LocalText;

  art: number;

  route?: Href;

  locked?: boolean;
};

// ==========================================
// CORE SERVICES
// ==========================================

const CORE: Service[] = [
  {
    id: 'detect',

    label: [
      'Disease\nDetection',
      'රෝග\nහඳුනාගැනීම',
      'நோய்\nகண்டறிதல்',
    ],

    art: 0,

    route: '/paddy-check',
  },

  {
    id: 'field',

    label: [
      'Field\nAssessment',
      'ක්ෂේත්‍ර\nඇගයීම',
      'வயல்\nமதிப்பீடு',
    ],

    art: 1,

    route: '/field-assessment',
  },

  {
    id: 'fertilizer',

    label: [
      'Fertilizer\nCalculator',
      'පොහොර\nගණනය',
      'உரக்\nகணிப்பான்',
    ],

    art: 2,

    route: '/fertilizer',

    locked: true,
  },

  {
    id: 'chat',

    label: [
      'AI\nAssistant',
      'AI\nසහායක',
      'AI\nஉதவியாளர்',
    ],

    art: 3,

    route: '/chat',

    locked: true,
  },
];

// ==========================================
// FARMER SERVICES
// ==========================================

const FARMER: Service[] = [
  {
    id: 'reports',

    label: [
      'My Reports',
      'මගේ වාර්තා',
      'என் அறிக்கைகள்',
    ],

    art: 4,

    route: '/reports',

    locked: true,
  },

  {
    id: 'history',

    label: [
      'Detection\nHistory',
      'රෝග\nඉතිහාසය',
      'கண்டறிதல்\nவரலாறு',
    ],

    art: 5,

    route: '/history',

    locked: true,
  },

  {
  id: 'booking',

  label: [
    'Field Visit\nBooking',
    'ක්ෂේත්‍ර\nසංචාරය',
    'வயல் பார்வை\nமுன்பதிவு',
  ],

  art: 6,

  route: '/field-visit-booking',

  locked: true,
},

  {
    id: 'profile',

    label: [
      'My Farmer\nProfile',
      'මගේ\nපැතිකඩ',
      'என்\nசுயவிவரம்',
    ],

    art: 7,

    route: '/profile',

    locked: true,
  },
];

// ==========================================
// SUPPORT & GOVERNMENT SERVICES
// ==========================================

const SUPPORT: Service[] = [
  {
    id: 'volunteer',

    label: [
      'Volunteer\nConsultation',

      'දුරකථනයෙන්\nඋපදෙස්',

      'தன்னார்வ\nஆலோசனை',
    ],

    art: 8,

    route: '/volunteer-consultation',
  },

  {
    id: 'government',

    label: [
      'Government\nServices',
      'රාජ්‍ය\nසේවා',
      'அரச\nசேவைகள்',
    ],

    art: GOVERNMENT_ART,

    route: '/government-services',
  },
  {
    id: 'guides',

    label: [
      'Learn &\nGuides',

      'ඉගෙනුම්\nමාර්ගෝපදේශ',

      'கற்றல்\nவழிகாட்டிகள்',
    ],

    art: 9,
  },
];

// ==========================================
// DASHBOARD PALETTES
// ==========================================

const LIGHT = {
  bg: '#FAF9EF',
  surface: '#FFFFFF',
  text: '#10251A',
  green: '#0A5B32',
  muted: '#5E6D62',
  border: '#DFE4D4',
  tile: '#E6E9D9',
  active: '#DFEEDB',
  shadow: '#263A2C',
};

const DARK: typeof LIGHT = {
  bg: '#17221D',
  surface: '#24332B',
  text: '#F0F5E9',
  green: '#A5D797',
  muted: '#BBC8B8',
  border: '#3A4D41',
  tile: '#E6E9D9',
  active: '#374D35',
  shadow: '#000000',
};

type ModalKind =
  | 'menu'
  | 'language'
  | 'auth'
  | 'services'
  | 'notice'
  | null;

// ==========================================
// ILLUSTRATED FEATURE ICONS
// ==========================================

function Illustration({
  index,
  size,
}: {
  index: number;
  size: number;
}) {
  if (index === GOVERNMENT_ART) {
    return <GovernmentIllustration size={size} />;
  }

  return (
    <View
      style={{
        width: size,

        height: size,

        overflow: 'hidden',

        borderRadius: size * 0.17,

        backgroundColor: '#E6E9D9',
      }}
    >
      <Image
        source={ART}

        resizeMode="stretch"

        style={{
          position: 'absolute',

          width: size * 4,

          height: size * 3,

          left: -(index % 4) * size,

          top:
            -Math.floor(index / 4) * size,
        }}

        accessible={false}
      />
    </View>
  );
}

// Code-drawn government service tile: no additional image required.
function GovernmentIllustration({ size }: { size: number }) {
  const badgeSize = size * 0.31;

  return (
    <LinearGradient
      colors={['#F3F0E0', '#DFE7D3']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      accessible={false}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.17,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          position: 'absolute',
          width: size * 0.76,
          height: size * 0.095,
          borderRadius: size * 0.1,
          bottom: size * 0.105,
          backgroundColor: '#C0C8B3',
          opacity: 0.7,
        }}
      />
      <Ionicons
        name="business"
        size={size * 0.65}
        color="#183F2B"
        style={{
          position: 'absolute',
          transform: [{ translateX: size * 0.025 }, { translateY: size * 0.025 }],
          opacity: 0.28,
        }}
      />
      <Ionicons
        name="business"
        size={size * 0.65}
        color="#2F7147"
      />
      <LinearGradient
        colors={['#FCE5A2', '#D6A448']}
        style={{
          position: 'absolute',
          right: size * 0.06,
          bottom: size * 0.08,
          width: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
          borderWidth: 1,
          borderColor: '#FFF4CE',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons
          name="leaf"
          size={badgeSize * 0.64}
          color="#28533A"
        />
      </LinearGradient>
    </LinearGradient>
  );
}

// ==========================================
// HOME SCREEN
// ==========================================

export default function HomeScreen() {
  const router = useRouter();
  const { openAccountPicker } = useAccountRole();

  const { openServices } =
    useLocalSearchParams<{
      openServices?: string;
    }>();

  const {
    status,
    logout,
  } = useSession();

  // GLOBAL THEME

  const {
    dark,
    toggleTheme,
  } = useAppTheme();

  // GLOBAL LANGUAGE

  const {
    language: lang,
    setLanguage: setLang,
  } = useTranslation();

  const signedIn =
    status === 'signedIn';

  const { width } =
    useWindowDimensions();

  const [modal, setModal] =
    useState<ModalKind>(null);

  // Open account selection only after the existing menu closes.
  const pendingAccountSwitch = useRef(false);
  const accountSwitchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      pendingAccountSwitch.current = false;
      if (accountSwitchTimer.current !== null) {
        clearTimeout(accountSwitchTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (openServices === '1') {
      setModal('services');
      router.setParams({ openServices: '' });
    }
  }, [openServices, router]);

  const [selected, setSelected] =
    useState<Service | null>(null);

  const [notice, setNotice] =
    useState('');

  const C = dark ? DARK : LIGHT;

  const s = styles(C);

  const languageIndex =
    languages.indexOf(lang);

  const t = (values: LocalText) =>
    values[
      languageIndex < 0
        ? 0
        : languageIndex
    ];

  const iconSize = Math.min(
    108,
    Math.max(
      46,
      (width - 32) / 4 - 10
    )
  );

  // ========================================
  // BANNER ANIMATION
  // ========================================

  const scan = useRef(
    new Animated.Value(0)
  ).current;

  const [
    reduceMotion,
    setReduceMotion,
  ] = useState(true);

  useEffect(() => {
    let mounted = true;

    AccessibilityInfo
      .isReduceMotionEnabled()
      .then(value => {
        if (mounted) {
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
      mounted = false;

      subscription.remove();
    };
  }, []);

  useEffect(() => {
    scan.setValue(0);

    if (reduceMotion) return;

    const loop = Animated.loop(
      Animated.timing(scan, {
        toValue: 1,

        duration: 3000,

        easing: Easing.linear,

        useNativeDriver: true,

        isInteraction: false,
      })
    );

    loop.start();

    return () => {
      loop.stop();

      scan.stopAnimation();
    };

  }, [reduceMotion, scan]);

  const heroWidth =
    Math.max(1, width - 24);

  const heroHeight = Math.max(
    170,
    Math.min(250, heroWidth / 2.15)
  );

  const imageWidth = Math.max(
    heroWidth,
    heroHeight * (1983 / 793)
  );

  const imageHeight =
    imageWidth * (793 / 1983);

  const imageLeft =
    (heroWidth - imageWidth) / 2;

  const imageTop =
    (heroHeight - imageHeight) / 2;

  const beamY = scan.interpolate({
    inputRange: [0, 1],

    outputRange: [
      0,
      imageHeight * 0.28,
    ],
  });

  const beamX = scan.interpolate({
    inputRange: [0, 1],

    outputRange: [
      0,
      -imageWidth * 0.012,
    ],
  });

  const beamOpacity =
    scan.interpolate({
      inputRange: [
        0,
        0.12,
        0.86,
        1,
      ],

      outputRange: [
        0,
        0.95,
        0.95,
        0,
      ],
    });

  const glowOpacity =
    scan.interpolate({
      inputRange: [0, 0.5, 1],

      outputRange: [
        0.15,
        0.75,
        0.15,
      ],
    });

  // ========================================
  // NAVIGATION
  // ========================================

  function showNotice(
    message: string
  ) {
    setNotice(message);

    setModal('notice');
  }

  function open(service: Service) {

    if (service.locked && !signedIn) {
      setSelected(service);

      setModal('auth');

      return;
    }

    if (service.route) {
      setModal(null);

      router.push(service.route);

      return;
    }

    showNotice(
      t([
        'This service is not connected yet.',

        'මෙම සේවාව තවම සම්බන්ධ කර නැත.',

        'இந்த சேவை இன்னும் இணைக்கப்படவில்லை.',
      ])
    );
  }

  function auth(
    route: '/login' | '/register'
  ) {
    setModal(null);

    router.push(route);
  }

  function finishAccountSelection() {
    if (!pendingAccountSwitch.current) return;

    pendingAccountSwitch.current = false;

    if (accountSwitchTimer.current !== null) {
      clearTimeout(accountSwitchTimer.current);
      accountSwitchTimer.current = null;
    }

    openAccountPicker();
  }

  function showAccountSelection() {
    if (pendingAccountSwitch.current) return;

    pendingAccountSwitch.current = true;

    // Fallback for Android/web where Modal.onDismiss may not fire.
    accountSwitchTimer.current = setTimeout(finishAccountSelection, 500);

    setModal(null);
  }

  async function handleLogout() {
    try {
      await logout();

      setModal(null);

    } catch {
      showNotice(
        t([
          'Unable to sign out. Please try again.',

          'ඉවත් වීමට නොහැකි විය. නැවත උත්සාහ කරන්න.',

          'வெளியேற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
        ])
      );
    }
  }

  // ========================================
  // SECTION HEADING
  // ========================================

  function heading(
    label: LocalText,
    icon: IconName
  ) {
    return (
      <View style={s.heading}>

        <Ionicons
          name={icon}

          size={23}

          color={C.green}
        />

        <Text style={s.headingText}>
          {t(label)}
        </Text>

      </View>
    );
  }

  // ========================================
  // FEATURE GRID
  // ========================================

  function grid(
    items: Service[],
    compact = false
  ) {
    return (
      <View style={s.grid}>

        {items.map(item => (
          <Pressable
            key={item.id}

            style={({ pressed }) => [
              s.tile,

              pressed && s.pressed,
            ]}

            onPress={() => open(item)}

            accessibilityRole="button"

            accessibilityLabel={
              t(item.label)
                .replace(/\n/g, ' ') +

              (
                item.locked && !signedIn

                  ? t([
                      ', Sign in required',
                      ', පිවිසීම අවශ්‍යයි',
                      ', உள்நுழைவு தேவை',
                    ])

                  : ''
              )
            }
          >
            <View>

              <Illustration
                index={item.art}

                size={
                  compact

                    ? Math.max(
                        40,
                        iconSize - 13
                      )

                    : iconSize
                }
              />

              {item.locked &&
                !signedIn && (

                  <View style={s.lock}>

                    <Ionicons
                      name="lock-closed"

                      size={12}

                      color="#A96C08"
                    />

                  </View>
                )}

            </View>

            <Text style={s.label}>
              {t(item.label)}
            </Text>

          </Pressable>
        ))}

      </View>
    );
  }

  function sections(
    compact = false
  ) {
    return (
      <>
        {heading(
          [
            'Core Services',
            'ප්‍රධාන සේවා',
            'முக்கிய சேவைகள்',
          ],
          'leaf'
        )}

        {grid(CORE, compact)}

        {heading(
          [
            'Farmer Services',
            'ගොවි සේවා',
            'விவசாயி சேவைகள்',
          ],
          'person-circle'
        )}

        {grid(FARMER, compact)}

        {heading(
          [
            'Support & Learning',
            'සහාය සහ ඉගෙනීම',
            'ஆதரவு மற்றும் கற்றல்',
          ],
          'book'
        )}

        {grid(SUPPORT, compact)}
      </>
    );
  }

  // ========================================
  // QUICK ACTIONS
  // ========================================

  const quick = [
    {
      text: [
        'Scan Paddy Leaf',
        'වී පත්‍රය ස්කෑන් කරන්න',
        'நெல் இலையைப் படம் எடு',
      ] as LocalText,

      art: 10,

      service: CORE[0],
    },

    {
      text: [
        'Ask AI Assistant',
        'AI සහායකගෙන් අසන්න',
        'AI உதவியாளரிடம் கேள்',
      ] as LocalText,

      art: 3,

      service: CORE[3],
    },

    {
      text: [
        'Request Consultation',
        'උපදේශනය ඉල්ලන්න',
        'ஆலோசனை கோரு',
      ] as LocalText,

      art: 11,

      service: {
        ...SUPPORT[0],

        locked: true,
      },
    },
  ];

  // ========================================
  // BOTTOM NAVIGATION
  // ========================================

  function handleBottomNavigation(tab: BottomTab) {
    switch (tab) {
      case 'home':
        setModal(null);
        break;
      case 'scan':
        open(CORE[0]);
        break;
      case 'services':
        setModal('services');
        break;
      case 'history':
        open(FARMER[1]);
        break;
      case 'profile':
        open(FARMER[3]);
        break;
    }
  }

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (
    <SafeAreaView style={s.container}>

      <StatusBar
        style={dark ? 'light' : 'dark'}
      />

      {/* HEADER */}

      <View style={s.header}>

        <Pressable
          style={s.headerAction}

          onPress={() => setModal('menu')}

          accessibilityLabel={t([
            'Open menu',
            'මෙනුව විවෘත කරන්න',
            'மெனுவைத் திறக்கவும்',
          ])}
        >
          <Ionicons
            name="menu"

            size={28}

            color={C.green}
          />
        </Pressable>

        {/* BRAND */}

        <View style={s.brand}>

          <LinearGradient
            colors={[
              '#287B45',
              '#073E26',
            ]}

            start={{ x: 0, y: 0 }}

            end={{ x: 1, y: 1 }}

            style={s.brandMark}
          >
            <Ionicons
              name="leaf"

              size={24}

              color="#F1F8D9"

              style={{
                transform: [
                  { rotate: '-12deg' },
                ],
              }}
            />

            <View style={s.brandSeed} />

          </LinearGradient>

          <View style={s.brandBlock}>

            <View style={s.brandLine}>

              <Text
                style={s.brandText}

                numberOfLines={1}

                adjustsFontSizeToFit

                minimumFontScale={0.65}
              >
                Govi Saviya
              </Text>

              <LinearGradient
                colors={[
                  '#E6C56A',
                  '#F4E1A0',
                ]}

                start={{ x: 0, y: 0 }}

                end={{ x: 1, y: 1 }}

                style={s.aiBadge}
              >
                <Text style={s.aiText}>
                  AI
                </Text>
              </LinearGradient>

            </View>

            <Text
              style={s.brandSubtitle}

              numberOfLines={1}

              adjustsFontSizeToFit
            >
              {t([
                'PADDY FARMING COMPANION',

                'වී ගොවිතැනේ සහායකයා',

                'நெல் விவசாயத் துணை',
              ])}
            </Text>

          </View>

        </View>

        {/* LANGUAGE SELECTOR */}

        <Pressable
          style={s.language}

          onPress={() =>
            setModal('language')
          }

          accessibilityLabel={t([
            'Change app language',
            'භාෂාව වෙනස් කරන්න',
            'மொழியை மாற்றவும்',
          ])}
        >
          <Text style={s.languageText}>
            {
              languageCodes[
                languageIndex
              ] ?? 'EN'
            }
          </Text>

          <Ionicons
            name="chevron-down"

            size={13}

            color={C.green}
          />
        </Pressable>

        {/* PROFILE */}

        <Pressable
          style={s.avatar}

          onPress={() => open(FARMER[3])}

          accessibilityLabel={t([
            'Profile',
            'පැතිකඩ',
            'சுயவிவரம்',
          ])}
        >
          <Ionicons
            name="person"

            size={20}

            color="#FFFFFF"
          />
        </Pressable>

      </View>

      {/* MAIN CONTENT */}

      <ScrollView
        showsVerticalScrollIndicator={false}

        contentContainerStyle={s.content}
      >

        {/* ANIMATED BANNER */}

        <View
          style={[
            s.hero,

            { height: heroHeight },
          ]}
        >

          <Image
            source={BANNER}

            resizeMode="cover"

            style={s.heroImage}

            accessible={false}
          />

          {!reduceMotion && (
            <Animated.View
              pointerEvents="none"

              style={[
                s.scanBeam,

                {
                  top:
                    imageTop +
                    imageHeight * 0.30,

                  left:
                    imageLeft +
                    imageWidth * 0.17,

                  width:
                    imageWidth * 0.10,

                  opacity: beamOpacity,

                  transform: [
                    { translateY: beamY },

                    { translateX: beamX },

                    { rotate: '5deg' },
                  ],
                },
              ]}
            >
              <LinearGradient
                colors={[
                  'rgba(90,255,140,0)',

                  'rgba(114,255,160,0.7)',

                  'rgba(90,255,140,0)',
                ]}

                style={s.beamGlow}
              />

              <View style={s.beamCore} />

            </Animated.View>
          )}

          <LinearGradient
            colors={[
              'transparent',

              'rgba(0,40,13,0.10)',

              'rgba(0,35,12,0.80)',
            ]}

            start={{ x: 0, y: 0.5 }}

            end={{ x: 1, y: 0.5 }}

            style={s.heroShade}
          >
            <View style={s.heroTextArea}>

              <Text style={s.heroTitle}>

                {t([
                  'Detect\nPaddy Diseases\nwith AI',

                  'AI මඟින්\nවී රෝග\nහඳුනාගන්න',

                  'AI மூலம்\nநெல் நோய்களைக்\nகண்டறியுங்கள்',
                ])}

              </Text>

              <Pressable
                style={({ pressed }) => [
                  s.scanButton,

                  pressed && s.pressed,
                ]}

                onPress={() => open(CORE[0])}

                accessibilityRole="button"
              >

                {!reduceMotion && (
                  <Animated.View
                    pointerEvents="none"

                    style={[
                      s.buttonGlow,

                      {
                        opacity: glowOpacity,
                      },
                    ]}
                  />
                )}

                <Ionicons
                  name="camera-outline"

                  size={21}

                  color="#FFFFFF"
                />

                <Text style={s.scanLabel}>

                  {t([
                    'Scan Now',

                    'ස්කෑන් කරන්න',

                    'ஸ்கேன் செய்',
                  ])}

                </Text>

                {lang === 'en' && (
                  <Ionicons
                    name="arrow-forward"

                    size={14}

                    color="#D6F1D0"
                  />
                )}

              </Pressable>

            </View>

          </LinearGradient>

        </View>

        {/* ALL FEATURE SECTIONS */}

        {sections()}

        {heading(
          [
            'Quick Actions',

            'ඉක්මන් ක්‍රියා',

            'விரைவு செயல்கள்',
          ],

          'flash'
        )}

        <View style={s.quickRow}>

          {quick.map(q => (
            <Pressable
              key={q.art}

              style={({ pressed }) => [
                s.quickCard,

                pressed && s.pressed,
              ]}

              onPress={() =>
                open(q.service)
              }
            >
              <Illustration
                index={q.art}

                size={34}
              />

              <Text style={s.quickLabel}>
                {t(q.text)}
              </Text>

            </Pressable>
          ))}

        </View>

      </ScrollView>

      {/* GLOBAL BOTTOM NAVIGATION */}

      <BottomNavigation
        active="home"
        onSelect={handleBottomNavigation}
        includeBottomInset={false}
      />

      {/* MENU AND OTHER MODALS */}

      <Modal
        visible={modal !== null}

        transparent

        animationType="fade"

        onDismiss={finishAccountSelection}

        onRequestClose={() =>
          setModal(null)
        }
      >

        <View style={s.backdrop}>

          <View style={s.sheet}>

            <Pressable
              style={s.close}

              onPress={() => setModal(null)}

              accessibilityLabel={t([
                'Close',
                'වසන්න',
                'மூடு',
              ])}
            >
              <Ionicons
                name="close"

                size={25}

                color={C.text}
              />
            </Pressable>

            <ScrollView
              style={{ flexGrow: 0 }}

              contentContainerStyle={
                s.sheetContent
              }
            >

              {/* MAIN MENU */}

              {modal === 'menu' && (
                <>

                  <Text style={s.modalTitle}>
                    Govi Saviya AI
                  </Text>

                  {!signedIn ? (

                    <Pressable
                      style={s.primary}

                      onPress={showAccountSelection}
                    >
                      <Text style={s.primaryText}>

                        {t([
                          'Sign In',

                          'පිවිසෙන්න',

                          'உள்நுழைக',
                        ])}

                      </Text>
                    </Pressable>

                  ) : (

                    <Pressable
                      style={s.primary}

                      onPress={handleLogout}
                    >
                      <Text style={s.primaryText}>

                        {t([
                          'Sign Out',

                          'ඉවත් වන්න',

                          'வெளியேறு',
                        ])}

                      </Text>
                    </Pressable>

                  )}

                  {/* ACCOUNT TYPE SELECTION */}

                  <Pressable
                    accessibilityRole="button"
                    style={s.listRow}
                    onPress={showAccountSelection}
                  >
                    <Ionicons
                      name="swap-horizontal-outline"
                      size={23}
                      color={C.green}
                    />

                    <Text style={s.listText}>
                      {t([
                        'Switch Account Type',
                        'ගිණුම් වර්ගය මාරු කරන්න',
                        'கணக்கு வகையை மாற்றவும்',
                      ])}
                    </Text>

                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={C.muted}
                    />
                  </Pressable>

                  {/* GLOBAL THEME BUTTON */}

                  <Pressable
                    style={s.listRow}

                    onPress={toggleTheme}

                    accessibilityRole="switch"

                    accessibilityState={{
                      checked: dark,
                    }}
                  >

                    <Ionicons
                      name={
                        dark

                          ? 'sunny-outline'

                          : 'moon-outline'
                      }

                      size={23}

                      color={C.green}
                    />

                    <Text style={s.listText}>

                      {t([
                        'Dark Mode',

                        'අඳුරු තේමාව',

                        'இருள் முறை',
                      ])}

                    </Text>

                    <View
                      style={[
                        s.switchTrack,

                        dark &&
                          s.switchActive,
                      ]}
                    >
                      <View
                        style={[
                          s.switchThumb,

                          dark &&
                            s.switchThumbActive,
                        ]}
                      />
                    </View>

                  </Pressable>

                  {/* GLOBAL LANGUAGE BUTTON */}

                  <Pressable
                    style={s.listRow}

                    onPress={() =>
                      setModal('language')
                    }
                  >
                    <Ionicons
                      name="language"

                      size={23}

                      color={C.green}
                    />

                    <Text style={s.listText}>

                      {t([
                        'App Language',

                        'යෙදුමේ භාෂාව',

                        'செயலி மொழி',
                      ])}

                    </Text>

                    <Text
                      style={{
                        color: C.muted,

                        fontSize: 12,

                        fontWeight: '600',
                      }}
                    >
                      {languageNames[
                        languageIndex
                      ]}
                    </Text>

                    <Ionicons
                      name="chevron-forward"

                      size={16}

                      color={C.muted}
                    />

                  </Pressable>

                  {/* SERVICE MENU */}

                  {[
                    ...CORE,

                    ...FARMER,

                    ...SUPPORT,
                  ].map(item => (

                    <Pressable
                      key={item.id}

                      style={s.listRow}

                      onPress={() => open(item)}
                    >
                      <Illustration
                        index={item.art}

                        size={36}
                      />

                      <Text style={s.listText}>

                        {t(item.label)
                          .replace(/\n/g, ' ')}

                      </Text>

                      {item.locked &&
                        !signedIn && (

                          <Ionicons
                            name="lock-closed-outline"

                            size={16}

                            color={C.muted}
                          />

                        )}

                    </Pressable>

                  ))}

                </>
              )}

              {/* LANGUAGE SELECTOR */}

              {modal === 'language' && (
                <>

                  <Text style={s.modalTitle}>

                    {t([
                      'App Language',

                      'යෙදුමේ භාෂාව',

                      'செயலி மொழி',
                    ])}

                  </Text>

                  {languages.map((l, i) => (

                    <Pressable
                      key={l}

                      style={[
                        s.listRow,

                        lang === l &&
                          s.selectedLanguage,
                      ]}

                      onPress={() => {

                        setLang(l);

                        setModal(null);

                      }}
                    >

                      <Text style={s.listText}>
                        {languageNames[i]}
                      </Text>

                      {lang === l && (
                        <Ionicons
                          name="checkmark-circle"

                          size={23}

                          color={C.green}
                        />
                      )}

                    </Pressable>

                  ))}

                </>
              )}

              {/* LOGIN REQUIRED */}

              {modal === 'auth' && (
                <>

                  <Ionicons
                    name="lock-closed-outline"

                    size={42}

                    color={C.green}

                    style={{
                      alignSelf: 'center',
                    }}
                  />

                  <Text style={s.modalTitle}>

                    {t([
                      'Sign in to continue',

                      'ඉදිරියට යාමට පිවිසෙන්න',

                      'தொடர உள்நுழைக',
                    ])}

                  </Text>

                  <Text style={s.modalText}>
                    {
                      selected

                        ? t(selected.label)
                            .replace(/\n/g, ' ')

                        : ''
                    }
                  </Text>

                  <Pressable
                    style={s.primary}

                    onPress={() =>
                      auth('/login')
                    }
                  >
                    <Text style={s.primaryText}>

                      {t([
                        'Sign In',

                        'පිවිසෙන්න',

                        'உள்நுழைக',
                      ])}

                    </Text>
                  </Pressable>

                  <Pressable
                    style={s.secondary}

                    onPress={() =>
                      auth('/register')
                    }
                  >
                    <Text style={s.secondaryText}>

                      {t([
                        'Create Account',

                        'ගිණුමක් සාදන්න',

                        'கணக்கை உருவாக்கு',
                      ])}

                    </Text>
                  </Pressable>

                  <Pressable
                    style={s.secondary}

                    onPress={() => setModal(null)}
                  >
                    <Text style={s.secondaryText}>

                      {t([
                        'Continue as Guest',

                        'අමුත්තෙකු ලෙස ඉදිරියට',

                        'விருந்தினராகத் தொடரவும்',
                      ])}

                    </Text>
                  </Pressable>

                </>
              )}

              {/* ALL SERVICES */}

              {modal === 'services' && (
                <>

                  <Text style={s.modalTitle}>

                    {t([
                      'All Services',

                      'සියලු සේවා',

                      'அனைத்து சேவைகள்',
                    ])}

                  </Text>

                  {sections(true)}

                </>
              )}

              {/* NOTICE */}

              {modal === 'notice' && (
                <>

                  <Ionicons
                    name="information-circle-outline"

                    size={40}

                    color={C.green}

                    style={{
                      alignSelf: 'center',
                    }}
                  />

                  <Text style={s.modalText}>
                    {notice}
                  </Text>

                  <Pressable
                    style={s.primary}

                    onPress={() => setModal(null)}
                  >
                    <Text style={s.primaryText}>

                      {t([
                        'OK',

                        'හරි',

                        'சரி',
                      ])}

                    </Text>
                  </Pressable>

                </>
              )}

            </ScrollView>

          </View>

        </View>

      </Modal>

    </SafeAreaView>
  );
}

// ==========================================
// RESPONSIVE THEMED STYLES
// ==========================================

const styles = (C: typeof LIGHT) =>
  StyleSheet.create({

    container: {
      flex: 1,

      backgroundColor: C.bg,
    },

    header: {
      flexDirection: 'row',

      alignItems: 'center',

      gap: 7,

      paddingHorizontal: 12,

      paddingVertical: 10,
    },

    headerAction: {
      width: 34,

      height: 44,

      justifyContent: 'center',

      alignItems: 'center',
    },

    brand: {
      flex: 1,

      minWidth: 0,

      flexDirection: 'row',

      alignItems: 'center',

      gap: 6,
    },

    brandMark: {
      width: 39,

      height: 39,

      borderRadius: 13,

      alignItems: 'center',

      justifyContent: 'center',

      borderWidth: 1,

      borderColor: '#79B77C',
    },

    brandSeed: {
      position: 'absolute',

      top: 6,

      right: 6,

      width: 5,

      height: 8,

      borderRadius: 4,

      backgroundColor: '#E9CE7D',

      transform: [
        { rotate: '35deg' },
      ],
    },

    brandBlock: {
      flex: 1,

      minWidth: 0,

      gap: 2,
    },

    brandLine: {
      flexDirection: 'row',

      alignItems: 'center',

      gap: 4,
    },

    brandText: {
      flexShrink: 1,

      fontSize: 23,

      fontWeight: '900',

      letterSpacing: -0.9,

      color: C.green,
    },

    aiBadge: {
      borderRadius: 6,

      paddingHorizontal: 5,

      paddingVertical: 3,
    },

    aiText: {
      fontSize: 11,

      fontWeight: '900',

      color: '#173A23',
    },

    brandSubtitle: {
      fontSize: 8,

      fontWeight: '700',

      letterSpacing: 0.65,

      color: C.muted,
    },

    language: {
      flexDirection: 'row',

      alignItems: 'center',

      gap: 4,

      borderRadius: 18,

      borderWidth: 1,

      borderColor: C.border,

      paddingHorizontal: 8,

      minHeight: 36,

      backgroundColor: C.active,
    },

    languageText: {
      fontSize: 12,

      fontWeight: '800',

      color: C.green,
    },

    avatar: {
      width: 35,

      height: 35,

      borderRadius: 18,

      backgroundColor: '#0A5B32',

      alignItems: 'center',

      justifyContent: 'center',
    },

    content: {
      paddingHorizontal: 12,

      paddingBottom: 22,
    },

    hero: {
      width: '100%',

      borderRadius: 20,

      overflow: 'hidden',

      backgroundColor: '#164A26',
    },

    heroImage: {
      position: 'absolute',

      top: 0,

      left: 0,

      width: '100%',

      height: '100%',
    },

    scanBeam: {
      position: 'absolute',

      height: 14,

      justifyContent: 'center',
    },

    beamGlow: {
      position: 'absolute',

      top: 0,

      bottom: 0,

      left: 0,

      right: 0,
    },

    beamCore: {
      height: 2,

      backgroundColor: '#E9FFEB',

      borderRadius: 2,
    },

    heroShade: {
      flex: 1,

      justifyContent: 'center',

      alignItems: 'flex-end',

      padding: 11,
    },

    heroTextArea: {
      width: '47%',

      gap: 10,
    },

    heroTitle: {
      color: '#FFFFFF',

      fontSize: 22,

      fontWeight: '900',

      lineHeight: 25,

      textShadowColor:
        'rgba(0,0,0,0.45)',

      textShadowRadius: 4,

      textShadowOffset: {
        width: 0,
        height: 1,
      },
    },

    scanButton: {
      borderRadius: 24,

      backgroundColor: '#075B32',

      borderWidth: 1,

      borderColor: '#D5F5D2',

      minHeight: 44,

      flexDirection: 'row',

      gap: 5,

      alignItems: 'center',

      justifyContent: 'center',

      paddingHorizontal: 7,

      paddingVertical: 7,

      overflow: 'hidden',
    },

    buttonGlow: {
      position: 'absolute',

      top: 0,

      bottom: 0,

      left: 0,

      right: 0,

      backgroundColor: '#2B8C49',

      borderRadius: 24,
    },

    scanLabel: {
      color: '#FFFFFF',

      fontWeight: '800',

      fontSize: 14,

      flexShrink: 1,
    },

    heading: {
      flexDirection: 'row',

      alignItems: 'center',

      gap: 8,

      marginTop: 23,

      marginBottom: 13,
    },

    headingText: {
      fontSize: 19,

      fontWeight: '900',

      color: C.text,

      flexShrink: 1,
    },

    grid: {
      flexDirection: 'row',

      flexWrap: 'wrap',

      rowGap: 28,
    },

    tile: {
      width: '25%',

      alignItems: 'center',

      paddingHorizontal: 2,

      gap: 7,
    },

    pressed: {
      opacity: 0.72,

      transform: [
        { scale: 0.97 },
      ],
    },

    lock: {
      position: 'absolute',

      top: 3,

      right: 3,

      width: 21,

      height: 21,

      borderRadius: 11,

      backgroundColor: '#FFF3CB',

      alignItems: 'center',

      justifyContent: 'center',
    },

    label: {
      color: C.text,

      fontSize: 12,

      fontWeight: '700',

      lineHeight: 16,

      textAlign: 'center',

      minHeight: 32,
    },

    quickRow: {
      flexDirection: 'row',

      gap: 7,
    },

    quickCard: {
      flex: 1,

      minHeight: 52,

      flexDirection: 'row',

      alignItems: 'center',

      gap: 4,

      padding: 5,

      borderRadius: 16,

      backgroundColor: C.active,
    },

    quickLabel: {
      flex: 1,

      fontSize: 10,

      fontWeight: '700',

      color: C.text,

      lineHeight: 13,
    },

    nav: {
      backgroundColor: C.surface,

      flexDirection: 'row',

      borderTopLeftRadius: 22,

      borderTopRightRadius: 22,

      borderTopWidth: 1,

      borderColor: C.border,

      paddingHorizontal: 6,

      paddingTop: 6,

      paddingBottom: 7,

      elevation: 4,
    },

    navItem: {
      flex: 1,

      minHeight: 57,

      justifyContent: 'center',

      alignItems: 'center',

      gap: 4,
    },

    activeNav: {
      borderTopWidth: 3,

      borderTopColor: C.green,
    },

    navText: {
      fontSize: 11,

      color: C.text,

      fontWeight: '600',

      textAlign: 'center',
    },

    backdrop: {
      flex: 1,

      backgroundColor:
        'rgba(0,0,0,0.5)',

      justifyContent: 'center',

      padding: 12,
    },

    sheet: {
      backgroundColor: C.surface,

      borderRadius: 24,

      maxHeight: '90%',

      padding: 16,
    },

    sheetContent: {
      gap: 12,

      paddingBottom: 12,
    },

    close: {
      alignSelf: 'flex-end',

      padding: 5,
    },

    modalTitle: {
      fontSize: 21,

      fontWeight: '800',

      color: C.text,

      textAlign: 'center',
    },

    modalText: {
      fontSize: 15,

      color: C.muted,

      textAlign: 'center',

      lineHeight: 21,
    },

    primary: {
      backgroundColor: '#0A5B32',

      padding: 13,

      borderRadius: 22,

      alignItems: 'center',
    },

    primaryText: {
      color: '#FFFFFF',

      fontWeight: '700',

      fontSize: 15,
    },

    secondary: {
      padding: 12,

      borderRadius: 22,

      borderWidth: 1,

      borderColor: C.green,

      alignItems: 'center',
    },

    secondaryText: {
      color: C.green,

      fontWeight: '700',
    },

    listRow: {
      flexDirection: 'row',

      alignItems: 'center',

      gap: 10,

      minHeight: 45,

      borderBottomWidth: 1,

      borderColor: C.border,

      paddingVertical: 8,
    },

    listText: {
      flex: 1,

      color: C.text,

      fontSize: 14,

      fontWeight: '600',
    },

    selectedLanguage: {
      backgroundColor: C.active,

      borderRadius: 12,

      paddingHorizontal: 12,
    },

    switchTrack: {
      width: 48,

      height: 27,

      borderRadius: 20,

      backgroundColor: C.border,

      justifyContent: 'center',

      padding: 3,
    },

    switchActive: {
      backgroundColor: '#287B45',
    },

    switchThumb: {
      width: 21,

      height: 21,

      borderRadius: 11,

      backgroundColor: '#FFFFFF',

      alignSelf: 'flex-start',

      elevation: 2,
    },

    switchThumbActive: {
      alignSelf: 'flex-end',
    },

  });