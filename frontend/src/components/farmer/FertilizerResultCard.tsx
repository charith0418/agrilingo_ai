import { PublishedFertilizerPlanCard } from './PublishedFertilizerPlanCard';
import { isPublishedPlan } from '@/services/fertilizerPlanApi';
import Ionicons from '@expo/vector-icons/Ionicons';

import { Image } from 'expo-image';

import {
  memo,
  useMemo,
} from 'react';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  images,
} from '@/constants/images';

import {
  appConfig,
} from '@/constants/config';

import {
  useTranslation,
} from '@/context/LanguageContext';

import {
  useAppTheme,
  type ThemeColors,
} from '@/context/ThemeContext';

import type {
  FertilizerRecommendation,
} from '@/types';

import {
  formatNumber,
} from '@/utils/units';

import {
  FertilizerItemCard,
} from './FertilizerItemCard';

import {
  FertilizerAIPreview,
  useFertilizerCopy,
} from './FertilizerVisuals';

// ==========================================
// PROPERTIES
// ==========================================

interface Props {

  result: FertilizerRecommendation;

  onViewDetails?: () => void;
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export const FertilizerResultCard = memo(

  function FertilizerResultCard({
    result,
    onViewDetails,
  }: Props) {

    const { t } = useTranslation();

    const {
      colors: C,
    } = useAppTheme();

    const tr = useFertilizerCopy();

    const s = useMemo(
      () => styles(C),
      [C],
    );

    if (result.publishedPlan !== undefined) {
      if (!isPublishedPlan(result.publishedPlan)) return <View style={s.card}><Text style={s.caption}>{t('fertilizer.invalidResult')}</Text></View>;
      return <PublishedFertilizerPlanCard plan={result.publishedPlan} onViewDetails={onViewDetails} />;
    }

    const demo =
      appConfig.useMockApi ||
      !result.isOfficial;

    return (

      <View
        style={s.wrap}
        accessibilityLiveRegion="polite"
      >

        {/* MAIN RESULT CARD */}

        <View style={s.card}>

          <View style={s.row}>

            <View
              style={{
                flex: 1,
                gap: 6,
              }}
            >

              <Text style={s.heading}>
                {t('fertilizer.resultGuideline')}
              </Text>

              <Text style={s.caption}>

                {t('fertilizer.forAreaStage', {

                  area: formatNumber(
                    result.area,
                  ),

                  unit: t(
                    `units.${result.unit}`,
                  ),

                  stage: t(
                    `fertilizer.stages.${result.stage}`,
                  ),

                })}

              </Text>

            </View>

            <Image
              source={images.fertilizerBags}
              style={s.bags}
              contentFit="cover"
              accessible={false}
            />

          </View>

          {/* RESULT INFORMATION */}

          <View style={s.notice}>

            <Ionicons
              name={
                demo
                  ? 'flask-outline'
                  : 'information-circle-outline'
              }
              size={23}
              color={C.warning}
            />

            <Text
              style={[
                s.caption,
                {
                  flex: 1,
                  color: C.text,
                },
              ]}
            >

              {demo

                ? tr([
                    'Demo result — quantities are examples, not instructions for applying fertilizer.',

                    'ආදර්ශ ප්‍රතිඵලයකි — ප්‍රමාණ උදාහරණ පමණි. පොහොර යෙදීමට භාවිත නොකරන්න.',

                    'மாதிரி முடிவு — அளவுகள் எடுத்துக்காட்டுகள் மட்டுமே. உரமிட பயன்படுத்த வேண்டாம்.',
                  ])

                : tr([
                    'Confirm suitability with a qualified agricultural officer before application.',

                    'පොහොර යෙදීමට පෙර සුදුසුකම කෘෂිකර්ම නිලධාරියෙකුගෙන් තහවුරු කරන්න.',

                    'உரமிடுவதற்கு முன் தகுதியான விவசாய அதிகாரியிடம் உறுதிப்படுத்தவும்.',
                  ])}

            </Text>

          </View>

          {/* FERTILIZER QUANTITIES */}

          {result.items.map(item => (

            <FertilizerItemCard
              key={item.type}
              item={item}
            />

          ))}

          {/* RULE SET INFORMATION */}

          <Text style={s.caption}>
            {t('fertilizer.ruleSet', {
              name: result.ruleSetName,
            })}
          </Text>

          {/* VIEW DETAILS */}

          {onViewDetails && (

            <Pressable
              testID="fertilizer-details"
              accessibilityRole="button"
              onPress={onViewDetails}
              style={({ pressed }) => [
                s.button,

                pressed && {
                  opacity: 0.75,
                },
              ]}
            >

              <Ionicons
                name="document-text-outline"
                size={21}
                color={C.primary}
              />

              <Text style={s.buttonText}>
                {t('fertilizer.viewDetails')}
              </Text>

              <Ionicons
                name="chevron-forward"
                size={19}
                color={C.primary}
              />

            </Pressable>

          )}

        </View>

        {/* FUTURE APPLICATION SCHEDULE */}

        <View
          style={[
            s.notice,
            { padding: 15 },
          ]}
        >

          <Ionicons
            name="calendar-outline"
            size={26}
            color={C.primary}
          />

          <View
            style={{
              flex: 1,
              gap: 5,
            }}
          >

            <Text
              style={{
                color: C.text,
                fontWeight: '800',
                fontSize: 16,
              }}
            >

              {tr([
                'Application schedule',
                'පොහොර යෙදීමේ කාලසටහන',
                'உரமிடும் கால அட்டவணை',
              ])}

            </Text>

            <Text style={s.caption}>

              {tr([
                'A verified date-based schedule will be available after backend integration. No application dates are available in the current result.',

                'පසුබිම් පද්ධතිය සම්බන්ධ කළ පසු තහවුරු කළ දිනයන් සහිත කාලසටහනක් ලබා ගත හැක. වර්තමාන ප්‍රතිඵලයේ යෙදීමේ දිනයන් නොමැත.',

                'பின்தள இணைப்புக்குப் பிறகு சரிபார்க்கப்பட்ட தேதி அடிப்படையிலான அட்டவணை கிடைக்கும். தற்போதைய முடிவில் உரமிடும் தேதிகள் இல்லை.',
              ])}

            </Text>

          </View>

        </View>

        {/* FUTURE AI GUIDANCE */}

        <FertilizerAIPreview />

      </View>
    );
  },
);
// DYNAMIC THEME
const styles = (C: ThemeColors) =>
  StyleSheet.create({

    wrap: {
      gap: 13,
    },

    card: {
      backgroundColor: C.primaryLight,
      borderRadius: 19,
      borderColor: C.border,
      borderWidth: 1,
      padding: 15,
      gap: 12,
    },

    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },

    heading: {
      fontSize: 19,
      fontWeight: '800',
      color: C.text,
    },

    caption: {
      fontSize: 13,
      lineHeight: 20,
      color: C.textSecondary,
    },

    bags: {
      width: 72,
      height: 70,
      borderRadius: 14,
    },

    notice: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 9,
      padding: 12,
      backgroundColor: C.surface,
      borderColor: C.border,
      borderWidth: 1,
      borderRadius: 13,
    },

    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 50,
      padding: 12,
      gap: 9,
      backgroundColor: C.surface,
      borderColor: C.border,
      borderWidth: 1,
      borderRadius: 13,
    },

    buttonText: {
      flex: 1,
      textAlign: 'center',
      color: C.primary,
      fontSize: 14,
      fontWeight: '700',
    },

  });