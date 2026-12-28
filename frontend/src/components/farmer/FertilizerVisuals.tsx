import Ionicons from '@expo/vector-icons/Ionicons';

import { useMemo } from 'react';

import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useAppTheme,
  type ThemeColors,
} from '@/context/ThemeContext';

import {
  useTranslation,
} from '@/context/LanguageContext';

import type {
  GrowthStage,
  FertilizerItem,
} from '@/types';

// ==========================================
// TRANSLATIONS
// ==========================================

type IconName = keyof typeof Ionicons.glyphMap;

export type LocalCopy = readonly [
  string,
  string,
  string,
];

export function useFertilizerCopy() {

  const { language } = useTranslation();

  return (copy: LocalCopy) =>
    copy[
      language === 'si'
        ? 1
        : language === 'ta'
          ? 2
          : 0
    ];
}

// ==========================================
// ICON CONFIGURATION
// ==========================================

type Appearance = {
  icon: IconName;
  light: string;
  dark: string;
  lightBg: string;
  darkBg: string;
};

const make = (
  icon: IconName,
  light: string,
  dark: string,
  lightBg: string,
  darkBg: string,
): Appearance => ({
  icon,
  light,
  dark,
  lightBg,
  darkBg,
});

// ==========================================
// GROWTH STAGE GRAPHICS
// ==========================================

export const STAGE_ART: Record<
  GrowthStage,
  Appearance
> = {

  landPreparation: make(
    'construct-outline',
    '#875A32',
    '#F2C18A',
    '#F5E8D7',
    '#493528',
  ),

  basal: make(
    'water-outline',
    '#21728C',
    '#A5DFEF',
    '#DDF1F5',
    '#23424C',
  ),

  tillering: make(
    'leaf-outline',
    '#35743C',
    '#B5E5AD',
    '#E3EFD8',
    '#304A36',
  ),

  panicleInitiation: make(
    'git-branch-outline',
    '#7561A3',
    '#D8C9FF',
    '#EAE3F7',
    '#403553',
  ),

  flowering: make(
    'flower-outline',
    '#A66B16',
    '#F4D28A',
    '#FAEDD3',
    '#4B3B25',
  ),
};

// ==========================================
// FERTILIZER GRAPHICS
// ==========================================

export const FERTILIZER_ART: Record<
  FertilizerItem['type'],
  Appearance
> = {

  urea: make(
    'flask-outline',
    '#356F9A',
    '#B3DFFF',
    '#E2EEF9',
    '#263F52',
  ),

  tsp: make(
    'layers-outline',
    '#875D3D',
    '#F7C59B',
    '#F5E7DB',
    '#49352B',
  ),

  mop: make(
    'diamond-outline',
    '#A74869',
    '#FFB6CE',
    '#F9E4ED',
    '#513042',
  ),

  zincSulphate: make(
    'cube-outline', '#62529B', '#D9CEFF', '#EEE8FA', '#403553',
  ),

  organic: make(
    'leaf-outline',
    '#34713C',
    '#B5E5AD',
    '#E4F0DA',
    '#314A36',
  ),
};

// ==========================================
// REUSABLE GRAPHIC COMPONENT
// ==========================================

export function FertilizerGlyph({
  appearance,
  size = 50,
}: {
  appearance: Appearance;
  size?: number;
}) {

  const { dark } = useAppTheme();

  return (
    <View
      accessible={false}
      style={{
        width: size,
        height: size,

        borderRadius: size * 0.30,

        backgroundColor: dark
          ? appearance.darkBg
          : appearance.lightBg,

        alignItems: 'center',

        justifyContent: 'center',
      }}
    >

      <Ionicons
        name={appearance.icon}
        size={size * 0.49}
        color={
          dark
            ? appearance.dark
            : appearance.light
        }
      />

    </View>
  );
}

// ==========================================
// AI GUIDANCE PREVIEW
// ==========================================

export function FertilizerAIPreview() {

  const {
    colors: C,
    dark,
  } = useAppTheme();

  const tr = useFertilizerCopy();

  const s = useMemo(
    () => styles(C),
    [C],
  );

  const accent = dark
    ? '#D7C4FF'
    : '#66439A';

  return (
    <View style={s.card}>

      <View style={s.row}>

        <View
          style={[
            s.aiIcon,
            {
              backgroundColor: dark
                ? '#403353'
                : '#EDE5F9',
            },
          ]}
        >

          <Ionicons
            name="sparkles-outline"
            size={26}
            color={accent}
          />

        </View>

        <View
          style={{
            flex: 1,
            gap: 4,
          }}
        >

          <Text style={s.title}>
            {tr([
              'AI fertilizer guidance',
              'AI පොහොර මාර්ගෝපදේශය',
              'AI உர வழிகாட்டல்',
            ])}
          </Text>

          <Text
            style={[
              s.badge,
              { color: accent },
            ]}
          >
            {tr([
              'Not connected yet',
              'තවම සම්බන්ධ කර නැත',
              'இன்னும் இணைக்கப்படவில்லை',
            ])}
          </Text>

        </View>

        <Ionicons
          name="lock-closed-outline"
          size={18}
          color={C.textSecondary}
        />

      </View>

      <Text style={s.body}>
        {tr([
          'When connected, AI will explain verified quantities, application timing and precautions. No AI recommendation has been generated for this result.',

          'සම්බන්ධ කළ පසු AI මඟින් තහවුරු කළ ප්‍රමාණ, යෙදීමේ කාලය සහ පූර්වාරක්ෂාව පැහැදිලි කරනු ඇත. මෙම ප්‍රතිඵලයට AI නිර්දේශයක් සකස් කර නැත.',

          'இணைக்கப்பட்டதும் AI சரிபார்க்கப்பட்ட அளவுகள், பயன்பாட்டு நேரம் மற்றும் முன்னெச்சரிக்கைகளை விளக்கும். இம்முடிவுக்கு AI பரிந்துரை உருவாக்கப்படவில்லை.',
        ])}
      </Text>

    </View>
  );
}

// ==========================================
// STYLES
// ==========================================

const styles = (C: ThemeColors) =>
  StyleSheet.create({

    card: {
      borderRadius: 17,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.surface,
      padding: 15,
      gap: 12,
    },

    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
    },

    aiIcon: {
      width: 50,
      height: 50,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
    },

    title: {
      fontSize: 17,
      fontWeight: '800',
      color: C.text,
    },

    badge: {
      fontSize: 12,
      fontWeight: '700',
    },

    body: {
      fontSize: 13,
      lineHeight: 21,
      color: C.textSecondary,
    },

  });