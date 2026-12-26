import React, { useState } from 'react';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import Ionicons from '@expo/vector-icons/Ionicons';

import { useAppTheme } from '@/context/ThemeContext';

import {
  ConsultationGraphic,
} from './ConsultationServicePicker';

import {
  CONSULTATION_DEMO,
  SPECIALTIES,
  type Specialty,
  useConsultationCopy,
} from './consultationCopy';

// ==========================================
// TYPES
// ==========================================

export type VolunteerChoice = {
  id: string;
  specialty: Specialty;
  name: string;
};

type Props = {
  value: VolunteerChoice | null;

  onChange: (
    value: VolunteerChoice | null
  ) => void;

  onContinue: () => void;
};

// ==========================================
// SPECIALIZATION ICONS
// ==========================================

const ICONS: Record<
  Specialty,
  React.ComponentProps<
    typeof Ionicons
  >['name']
> = {
  disease: 'leaf-outline',

  nutrition: 'flask-outline',

  pests: 'bug-outline',

  water: 'water-outline',

  growth: 'trending-up-outline',

  general: 'help-circle-outline',
};

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function VolunteerSelector({
  value,
  onChange,
  onContinue,
}: Props) {

  const {
    colors: C,
    dark,
  } = useAppTheme();

  const tr = useConsultationCopy();

  // ========================================
  // PAID SERVICE COLORS
  // ========================================

  const paidColor = dark
    ? '#FFB4A8'
    : '#B94336';

  const paidBackground = dark
    ? '#482824'
    : '#FBE4E0';

  // ========================================
  // SELECTED SPECIALIZATION
  // ========================================

  const [
    specialty,
    setSpecialty,
  ] = useState<Specialty | null>(
    value?.specialty ?? null
  );

  // ========================================
  // AVAILABLE DEMO SPECIALISTS
  // ========================================

  const options: VolunteerChoice[] =

    specialty && CONSULTATION_DEMO

      ? [1, 2].map(n => ({
          id:
            'demo-' +
            specialty +
            '-' +
            n,

          specialty,

          name:
            tr([
              'Demo specialist',

              'ආදර්ශ උපදේශක',

              'மாதிரி நிபுணர்',
            ]) +
            ' ' +
            n,
        }))

      : [];

  const selected = options.some(
    item => item.id === value?.id
  );

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (

    <View style={s.screen}>

      {/* ==================================
          FIELD VISIT BANNER
      ================================== */}

      <View
        style={[
          s.hero,
          {
            backgroundColor:
              C.header,
          },
        ]}
      >

        <View
          style={{
            flex: 1,

            gap: 10,
          }}
        >

          {/* Paid service badge */}

          <View
            style={[
              s.heroPaidBadge,
              {
                backgroundColor:
                  '#FBE4E0',
              },
            ]}
          >

            <Ionicons
              name="wallet-outline"

              size={15}

              color="#B94336"
            />

            <Text
              style={[
                s.heroPaidText,
                {
                  color:
                    '#B94336',
                },
              ]}
            >

              {tr([
                'PAID SERVICE',

                'ගාස්තු සහිත සේවාව',

                'கட்டண சேவை',
              ])}

            </Text>

          </View>

          {/* Main heading */}

          <Text
            style={[
              s.heroTitle,
              {
                color:
                  C.onHeader,
              },
            ]}
          >

            {tr([
              'Bring help to your field',

              'ඔබේ කුඹුරට උපදෙස්',

              'உங்கள் வயலுக்கு உதவி',
            ])}

          </Text>

          {/* Banner description */}

          <Text
            style={[
              s.body,
              {
                color:
                  C.onHeader,
              },
            ]}
          >

            {tr([
              'Arrange a visit from a specialist who can inspect your crop.',

              'ඔබේ වගාව පරීක්ෂා කිරීමට සුදුසු උපදේශකයෙකු තෝරන්න.',

              'உங்கள் பயிரை நேரில் பார்வையிட நிபுணரைத் தேர்ந்தெடுங்கள்.',
            ])}

          </Text>

        </View>

        {/* Existing 3D graphic */}

        <ConsultationGraphic
          service="field"

          size={84}
        />

      </View>

      {/* ==================================
          SPECIALIZATION HEADING
      ================================== */}

      <Text
        style={[
          s.heading,
          {
            color: C.text,
          },
        ]}
      >

        {tr([
          'What is your farming problem?',

          'ඔබේ වගා ගැටලුව කුමක්ද?',

          'உங்கள் விவசாயப் பிரச்சினை என்ன?',
        ])}

      </Text>

      {/* ==================================
          SPECIALIZATION GRID
      ================================== */}

      <View style={s.grid}>

        {(
          Object.keys(
            SPECIALTIES
          ) as Specialty[]
        ).map(key => {

          const active =
            specialty === key;

          return (

            <Pressable

              key={key}

              accessibilityRole="radio"

              accessibilityState={{
                checked: active,
              }}

              onPress={() => {
                if (
                  specialty !== key
                ) {
                  setSpecialty(key);

                  onChange(null);
                }
              }}

              style={({ pressed }) => [
                s.tile,

                {
                  backgroundColor:
                    active
                      ? C.primaryLight
                      : C.surface,

                  borderColor:
                    active
                      ? C.primary
                      : C.border,

                  opacity:
                    pressed
                      ? 0.8
                      : 1,
                },
              ]}

            >

              <View style={s.tileTop}>

                <Ionicons

                  name={ICONS[key]}

                  size={25}

                  color={C.primary}

                />

                <Ionicons

                  name={
                    active

                      ? 'checkmark-circle'

                      : 'ellipse-outline'
                  }

                  size={20}

                  color={
                    active

                      ? C.primary

                      : C.textSecondary
                  }

                />

              </View>

              <Text
                style={[
                  s.tileTitle,
                  {
                    color:
                      C.text,
                  },
                ]}
              >

                {tr(
                  SPECIALTIES[key]
                )}

              </Text>

            </Pressable>

          );
        })}

      </View>

      {/* ==================================
          SPECIALIST HEADING
      ================================== */}

      {specialty && (

        <Text
          style={[
            s.heading,
            {
              color: C.text,
            },
          ]}
        >

          {tr([
            'Choose a person to visit',

            'කුඹුරට පැමිණෙන උපදේශකයා තෝරන්න',

            'வருகை தரும் நிபுணரைத் தேர்ந்தெடுங்கள்',
          ])}

        </Text>

      )}

      {/* ==================================
          SERVICE AVAILABILITY NOTICE
      ================================== */}

      <View
        style={[
          s.notice,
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
            s.body,
            {
              flex: 1,

              color:
                C.textSecondary,
            },
          ]}
        >

          {CONSULTATION_DEMO

            ? tr([
                'Demo profiles only. No real specialist or visit is available yet.',

                'ආදර්ශ පැතිකඩ පමණි. සැබෑ උපදේශකයෙකු හෝ හමුවක් තවම ලබාගත නොහැක.',

                'மாதிரி சுயவிவரங்கள் மட்டுமே. உண்மையான நிபுணர் அல்லது வருகை இன்னும் கிடைக்கவில்லை.',
              ])

            : tr([
                'The specialist directory is not connected yet.',

                'උපදේශක නාමාවලිය තවම සම්බන්ධ නැත.',

                'நிபுணர் பட்டியல் இன்னும் இணைக்கப்படவில்லை.',
              ])}

        </Text>

      </View>

      {/* ==================================
          SPECIALIST PROFILES
      ================================== */}

      {options.map(item => {

        const active =
          item.id === value?.id;

        return (

          <Pressable

            key={item.id}

            accessibilityRole="radio"

            accessibilityState={{
              checked: active,
            }}

            onPress={() =>
              onChange(item)
            }

            style={({ pressed }) => [
              s.profile,

              {
                backgroundColor:
                  active

                    ? C.primaryLight

                    : C.surface,

                borderColor:
                  active

                    ? C.primary

                    : C.border,

                opacity:
                  pressed
                    ? 0.8
                    : 1,
              },
            ]}

          >

            {/* Specialist avatar */}

            <View
              style={[
                s.avatar,
                {
                  backgroundColor:
                    C.background,
                },
              ]}
            >

              <Ionicons

                name="person-outline"

                size={26}

                color={C.primary}

              />

            </View>

            {/* Specialist information */}

            <View
              style={{
                flex: 1,

                gap: 7,
              }}
            >

              <Text
                style={[
                  s.name,
                  {
                    color:
                      C.text,
                  },
                ]}
              >

                {item.name}

              </Text>

              <Text
                style={[
                  s.body,
                  {
                    color:
                      C.textSecondary,
                  },
                ]}
              >

                {tr(
                  SPECIALTIES[
                    item.specialty
                  ]
                )}

              </Text>

              {/* Paid service badge */}

              <View
                style={[
                  s.feeBadge,
                  {
                    backgroundColor:
                      paidBackground,
                  },
                ]}
              >

                <Ionicons

                  name="wallet-outline"

                  size={14}

                  color={paidColor}

                />

                <Text
                  style={[
                    s.feeText,
                    {
                      color:
                        paidColor,
                    },
                  ]}
                >

                  {tr([
                    'Visit Fee Applies',

                    'පැමිණීමේ ගාස්තුව අදාළ වේ',

                    'வருகைக் கட்டணம் உண்டு',
                  ])}

                </Text>

              </View>

            </View>

            {/* Selection indicator */}

            <Ionicons

              name={
                active

                  ? 'radio-button-on'

                  : 'radio-button-off'
              }

              size={23}

              color={C.primary}

            />

          </Pressable>

        );
      })}

      {/* ==================================
          VISIT FEE INFORMATION
      ================================== */}

      <View
        style={[
          s.paymentNotice,
          {
            backgroundColor:
              paidBackground,
          },
        ]}
      >

        <Ionicons

          name="wallet-outline"

          size={23}

          color={paidColor}

        />

        <View
          style={{
            flex: 1,

            gap: 5,
          }}
        >

          <Text
            style={[
              s.paymentTitle,
              {
                color:
                  paidColor,
              },
            ]}
          >

            {tr([
              'Visit fee information',

              'පැමිණීමේ ගාස්තුව',

              'வருகைக் கட்டணத் தகவல்',
            ])}

          </Text>

          <Text
            style={[
              s.body,
              {
                color:
                  paidColor,
              },
            ]}
          >

            {tr([
              'The visit fee will be confirmed before your appointment.',

              'හමුව තහවුරු කිරීමට පෙර පැමිණීමේ ගාස්තුව දැනුම් දෙනු ඇත.',

              'முன்பதிவை உறுதிப்படுத்துவதற்கு முன் வருகைக் கட்டணம் தெரிவிக்கப்படும்.',
            ])}

          </Text>

        </View>

      </View>

      {/* ==================================
          CONTINUE BUTTON
      ================================== */}

      <Pressable

        accessibilityRole="button"

        accessibilityState={{
          disabled: !selected,
        }}

        disabled={!selected}

        onPress={onContinue}

        style={({ pressed }) => [
          s.button,

          {
            backgroundColor:
              C.header,

            opacity:
              !selected

                ? 0.45

                : pressed

                  ? 0.8

                  : 1,
          },
        ]}

      >

        <Text
          style={[
            s.buttonText,
            {
              color: C.onHeader,
            },
          ]}
        >

          {tr([
            'Continue to field details',

            'කුඹුරේ විස්තර ලබාදෙන්න',

            'வயல் விவரங்களுக்குத் தொடர்க',
          ])}

        </Text>

        <Ionicons

          name="arrow-forward"

          size={21}

          color={C.onHeader}

        />

      </Pressable>

    </View>

  );
}

// ==========================================
// STYLES
// ==========================================

const s = StyleSheet.create({

  screen: {
    gap: 14,
  },

  // ========================================
  // MAIN BANNER
  // ========================================

  hero: {
    flexDirection: 'row',

    alignItems: 'center',

    gap: 12,

    borderRadius: 20,

    padding: 18,
  },

  heroPaidBadge: {
    alignSelf: 'flex-start',

    flexDirection: 'row',

    alignItems: 'center',

    gap: 5,

    borderRadius: 20,

    paddingHorizontal: 10,

    paddingVertical: 6,

    maxWidth: '100%',
  },

  heroPaidText: {
    flexShrink: 1,

    fontSize: 10,

    fontWeight: '800',

    lineHeight: 16,
  },

  heroTitle: {
    fontSize: 22,

    lineHeight: 30,

    fontWeight: '800',
  },

  body: {
    fontSize: 13,

    lineHeight: 20,
  },

  heading: {
    fontSize: 18,

    lineHeight: 26,

    fontWeight: '800',
  },

  // ========================================
  // SPECIALIZATION GRID
  // ========================================

  grid: {
    flexDirection: 'row',

    flexWrap: 'wrap',

    gap: 10,
  },

  tile: {
    flexBasis: '46%',

    flexGrow: 1,

    minHeight: 90,

    borderRadius: 14,

    borderWidth: 1,

    padding: 12,

    gap: 10,
  },

  tileTop: {
    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'space-between',
  },

  tileTitle: {
    fontSize: 14,

    lineHeight: 20,

    fontWeight: '700',
  },

  // ========================================
  // AVAILABILITY NOTICE
  // ========================================

  notice: {
    flexDirection: 'row',

    alignItems: 'flex-start',

    gap: 9,

    borderRadius: 12,

    borderWidth: 1,

    padding: 12,
  },

  // ========================================
  // SPECIALIST PROFILE
  // ========================================

  profile: {
    flexDirection: 'row',

    alignItems: 'center',

    gap: 12,

    borderWidth: 1,

    borderRadius: 14,

    padding: 13,
  },

  avatar: {
    width: 48,

    height: 48,

    borderRadius: 24,

    alignItems: 'center',

    justifyContent: 'center',
  },

  name: {
    fontSize: 15,

    fontWeight: '800',
  },

  // ========================================
  // PAID SERVICE BADGE
  // ========================================

  feeBadge: {
    alignSelf: 'flex-start',

    flexDirection: 'row',

    alignItems: 'center',

    gap: 5,

    borderRadius: 8,

    paddingHorizontal: 9,

    paddingVertical: 5,

    maxWidth: '100%',
  },

  feeText: {
    flexShrink: 1,

    fontSize: 11,

    fontWeight: '700',

    lineHeight: 17,
  },

  // ========================================
  // FEE INFORMATION
  // ========================================

  paymentNotice: {
    flexDirection: 'row',

    alignItems: 'flex-start',

    gap: 11,

    borderRadius: 14,

    padding: 14,
  },

  paymentTitle: {
    fontSize: 14,

    lineHeight: 21,

    fontWeight: '800',
  },

  // ========================================
  // CONTINUE BUTTON
  // ========================================

  button: {
    minHeight: 52,

    flexDirection: 'row',

    gap: 10,

    alignItems: 'center',

    justifyContent: 'center',

    padding: 14,

    borderRadius: 13,
  },

  buttonText: {
    flexShrink: 1,

    fontSize: 14,

    lineHeight: 21,

    textAlign: 'center',

    fontWeight: '700',
  },

});