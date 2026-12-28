import Ionicons from '@expo/vector-icons/Ionicons';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  useAppTheme,
} from '@/context/ThemeContext';

import {
  useTranslation,
} from '@/context/LanguageContext';

// ==========================================
// NAVIGATION TYPES
// ==========================================

export type BottomTab =
  | 'home'
  | 'scan'
  | 'services'
  | 'history'
  | 'profile';

type IconName =
  keyof typeof Ionicons.glyphMap;

type LocalText = [
  string,
  string,
  string,
];

interface BottomNavigationProps {

  active: BottomTab;

  onSelect: (tab: BottomTab) => void;

  includeBottomInset?: boolean;
}

// ==========================================
// ORIGINAL DASHBOARD COLORS
// ==========================================

const LIGHT = {

  surface: '#FFFFFF',

  text: '#10251A',

  green: '#0A5B32',

  border: '#DFE4D4',
};

const DARK: typeof LIGHT = {

  surface: '#24332B',

  text: '#F0F5E9',

  green: '#A5D797',

  border: '#3A4D41',
};

// ==========================================
// NAVIGATION ITEMS
// ==========================================

const TABS: {

  id: BottomTab;

  label: LocalText;

  icon: IconName;

}[] = [

  {
    id: 'home',

    label: [
      'Home',
      'මුල් පිටුව',
      'முகப்பு',
    ],

    icon: 'home',
  },

  {
    id: 'scan',

    label: [
      'Scan',
      'ස්කෑන්',
      'ஸ்கேன்',
    ],

    icon: 'camera-outline',
  },

  {
    id: 'services',

    label: [
      'Services',
      'සේවා',
      'சேவைகள்',
    ],

    icon: 'grid-outline',
  },

  {
    id: 'history',

    label: [
      'History',
      'ඉතිහාසය',
      'வரலாறு',
    ],

    icon: 'time-outline',
  },

  {
    id: 'profile',

    label: [
      'Profile',
      'පැතිකඩ',
      'சுயவிவரம்',
    ],

    icon: 'person-outline',
  },

];

// ==========================================
// MAIN NAVIGATION COMPONENT
// ==========================================

export default function BottomNavigation({

  active,

  onSelect,

  includeBottomInset = true,

}: BottomNavigationProps) {

  const { dark } = useAppTheme();

  const { language } = useTranslation();

  const insets = useSafeAreaInsets();

  const C = dark ? DARK : LIGHT;

  const s = styles(C);

  const languageIndex =
    language === 'si'
      ? 1
      : language === 'ta'
        ? 2
        : 0;

  return (

    <View
      style={[

        s.nav,

        {
          paddingBottom:
            7 +
            (
              includeBottomInset
                ? insets.bottom
                : 0
            ),
        },

      ]}
    >

      {TABS.map(tab => {

        const selected =
          active === tab.id;

        const label =
          tab.label[languageIndex];

        return (

          <Pressable

            key={tab.id}

            accessibilityRole="button"

            accessibilityLabel={label}

            accessibilityState={{
              selected,
            }}

            onPress={() =>
              onSelect(tab.id)
            }

            style={({ pressed }) => [

              s.navItem,

              selected && s.activeNav,

              pressed && {
                opacity: 0.7,
              },

            ]}
          >

            <Ionicons
              name={tab.icon}

              size={25}

              color={
                selected
                  ? C.green
                  : C.text
              }
            />

            <Text

              style={[

                s.navText,

                selected && {
                  color: C.green,

                  fontWeight: '700',
                },

              ]}

            >
              {label}
            </Text>

          </Pressable>

        );
      })}

    </View>
  );
}

// ==========================================
// ORIGINAL DASHBOARD STYLES
// ==========================================

const styles = (C: typeof LIGHT) =>
  StyleSheet.create({

    nav: {

      backgroundColor: C.surface,

      flexDirection: 'row',

      borderTopLeftRadius: 22,

      borderTopRightRadius: 22,

      borderTopWidth: 1,

      borderColor: C.border,

      paddingHorizontal: 6,

      paddingTop: 6,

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

  });