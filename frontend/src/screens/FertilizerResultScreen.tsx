import { isPublishedPlan } from '@/services/fertilizerPlanApi';
import { FERTILIZER_NAMES } from '@/components/farmer/PublishedFertilizerPlanCard';
import Ionicons from '@expo/vector-icons/Ionicons';

import {
  router,
  useLocalSearchParams,
} from 'expo-router';

import {
  StatusBar,
} from 'expo-status-bar';

import {
  useCallback,
  useMemo,
} from 'react';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  FertilizerResultCard,
} from '@/components/farmer/FertilizerResultCard';

import {
  useFertilizerCopy,
} from '@/components/farmer/FertilizerVisuals';

import {
  appConfig,
} from '@/constants/config';

import {
  useTranslation,
} from '@/context/LanguageContext';

import {
  useSignedInUser,
} from '@/context/SessionContext';

import {
  useAppTheme,
  type ThemeColors,
} from '@/context/ThemeContext';

import {
  useAsyncData,
} from '@/hooks/useAsyncData';

import {
  fertilizerApi,
} from '@/services/fertilizerApi';

import {
  isOfflineError,
} from '@/services/apiError';

import {
  isValidRecommendation,
} from '@/utils/fertilizerCalculator';

import {
  formatNumber,
} from '@/utils/units';

// ==========================================
// SCREEN
// ==========================================

export default function FertilizerResultScreen() {

  const {
    t,
    tApiError,
  } = useTranslation();

  const tr = useFertilizerCopy();

  const {
    colors: C,
    dark,
  } = useAppTheme();

  const s = useMemo(
    () => styles(C),
    [C],
  );

  const user = useSignedInUser();

  const { id } = useLocalSearchParams<{
    id?: string;
  }>();

  // ==========================================
  // LOAD SAVED RECOMMENDATION
  // ==========================================

  const loader = useCallback(() => {

    if (!id) {

      return Promise.reject(
        new Error('missing id'),
      );
    }

    return fertilizerApi
      .getRecommendationById(
        user.id,
        id,
      );

  }, [id, user.id]);

  const {
    data,
    error,
    isLoading,
    reload,
  } = useAsyncData(loader);

  const valid =
    !!data &&
    (data.publishedPlan !== undefined ? isPublishedPlan(data.publishedPlan) : isValidRecommendation(data));

  // ==========================================
  // NAVIGATION
  // ==========================================

  const back = () => {

    if (router.canGoBack()) {

      router.back();

    } else {

      router.replace('/fertilizer');

    }
  };

  // ==========================================
  // SHARE REPORT
  // ==========================================

  const share = () => {

    if (!data || !valid) {
      return;
    }

    if (data.publishedPlan && isPublishedPlan(data.publishedPlan)) {
      const p = data.publishedPlan;
      const lines = [
        tr(['Whole-crop fertilizer schedule (not one application)', 'සම්පූර්ණ වගා කාලයේ පොහොර කාලසටහන (එකවර යෙදීමට නොවේ)', 'முழுப் பயிர் கால உர அட்டவணை (ஒரே தடவைக்கு அல்ல)']),
        ...p.totals.map(item => tr(FERTILIZER_NAMES[item.type]) + ': ' + formatNumber(item.quantityKg, 3) + ' ' + t('units.kg')),
        ...p.schedule.map(row => (row.plannedDate ?? tr(['Week', 'සතිය', 'வாரம்']) + ' ' + row.week) + ': ' + row.items.map(item => tr(FERTILIZER_NAMES[item.type]) + ' ' + formatNumber(item.quantityKg, 3) + ' ' + t('units.kg')).join(', ')),
        ...p.guidance, p.source.url,
      ];
      Share.share({ message: lines.join('\n') }).catch(() => undefined);
      return;
    }

    const lines = [

      `${t('common.appName')} – ${t('fertilizer.resultTitle')}`,

      t('fertilizer.forAreaStage', {

        area: formatNumber(data.area),

        unit: t(
          `units.${data.unit}`,
        ),

        stage: t(
          `fertilizer.stages.${data.stage}`,
        ),

      }),

      ...data.items.map(
        item =>
          `• ${item.type === 'zincSulphate' ? tr(FERTILIZER_NAMES.zincSulphate) : t(`fertilizer.types.${item.type}`)}: ${formatNumber(item.quantityKg, 1)} ${t('units.kg')}`,
      ),

      t('fertilizer.ruleSet', {
        name: data.ruleSetName,
      }),

      appConfig.useMockApi ||
      !data.isOfficial

        ? t('fertilizer.demoWarning')

        : tr([
            'Confirm with an agricultural officer before application.',

            'පොහොර යෙදීමට පෙර කෘෂිකර්ම නිලධාරියෙකුගෙන් තහවුරු කරගන්න.',

            'உரமிடுவதற்கு முன் விவசாய அதிகாரியிடம் உறுதிப்படுத்தவும்.',
          ]),

    ];

    Share.share({
      message: lines.join('\n'),
    }).catch(() => undefined);
  };

  // ==========================================
  // UI
  // ==========================================

  return (

    <SafeAreaView
      style={s.screen}
      edges={[
        'top',
        'bottom',
        'left',
        'right',
      ]}
    >

      <StatusBar
        style={dark ? 'light' : 'dark'}
      />

      {/* HEADER */}

      <View style={s.header}>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr([
            'Back',
            'ආපසු',
            'பின்',
          ])}
          onPress={back}
          style={s.iconButton}
        >

          <Ionicons
            name="arrow-back"
            color={C.primary}
            size={23}
          />

        </Pressable>

        <Text style={s.title}>
          {t('fertilizer.resultTitle')}
        </Text>

        {valid && (

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              t('common.share')
            }
            onPress={share}
            style={s.iconButton}
          >

            <Ionicons
              name="share-outline"
              color={C.primary}
              size={22}
            />

          </Pressable>

        )}

      </View>

      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >

        {/* LOADING */}

        {isLoading ? (

          <View style={s.card}>

            <ActivityIndicator
              color={C.primary}
              size="large"
            />

            <Text style={s.body}>

              {tr([
                'Loading your saved result…',

                'සුරැකි ප්‍රතිඵලය ලබා ගනිමින්…',

                'சேமித்த முடிவை ஏற்றுகிறது…',
              ])}

            </Text>

          </View>

        ) : error || !data || !valid ? (

          /* ERROR STATE */

          <View style={s.card}>

            <Ionicons
              name={
                isOfflineError(error)
                  ? 'cloud-offline-outline'
                  : 'alert-circle-outline'
              }
              size={28}
              color={C.warning}
            />

            <Text style={s.body}>

              {id
                ? error
                  ? tApiError(error)
                  : data
                    ? t('fertilizer.invalidResult')
                    : t('fertilizer.notFound')
                : t('fertilizer.notFound')}

            </Text>

            {!!id && (

              <Pressable
                accessibilityRole="button"
                onPress={() => reload()}
                style={s.button}
              >

                <Text style={s.buttonText}>

                  {tr([
                    'Retry',
                    'නැවත උත්සාහ කරන්න',
                    'மீண்டும் முயற்சி',
                  ])}

                </Text>

              </Pressable>

            )}

          </View>

        ) : (

          <>

            {/* RECOMMENDATION */}

            <FertilizerResultCard
              result={data}
            />

            {!data.publishedPlan && <>
            {/* APPLICATION ADVICE */}

            <View style={s.card}>

              <Text style={s.heading}>
                {t('fertilizer.applicationAdvice')}
              </Text>

              {data.advice.map(key => (

                <View
                  key={key}
                  style={s.row}
                >

                  <Ionicons
                    name="checkmark-circle-outline"
                    size={22}
                    color={C.success}
                  />

                  <Text style={s.body}>
                    {t(`fertilizer.advice.${key}`)}
                  </Text>

                </View>

              ))}

            </View>

            {/* PRECAUTIONS */}

            <View style={s.card}>

              <Text style={s.heading}>
                {t('fertilizer.notesTitle')}
              </Text>

              {data.notes.map(key => (

                <View
                  key={key}
                  style={s.row}
                >

                  <Ionicons
                    name="information-circle-outline"
                    size={22}
                    color={C.warning}
                  />

                  <Text style={s.body}>
                    {t(`fertilizer.notes.${key}`)}
                  </Text>

                </View>

              ))}

            </View>

            </>}
            {/* RETURN TO CALCULATOR */}

            <Pressable
              onPress={back}
              accessibilityRole="button"
              style={s.button}
            >

              <Ionicons
                name="refresh-outline"
                size={20}
                color={C.onHeader}
              />

              <Text style={s.buttonText}>

                {tr([
                  'Back to calculator',
                  'ගණකය වෙත ආපසු',
                  'கணிப்பானுக்குத் திரும்பு',
                ])}

              </Text>

            </Pressable>

          </>

        )}

      </ScrollView>

    </SafeAreaView>
  );
}

// ==========================================
// GLOBAL THEME STYLES
// ==========================================

const styles = (C: ThemeColors) =>
  StyleSheet.create({

    screen: {
      flex: 1,
      backgroundColor: C.background,
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 14,
      gap: 10,
      borderBottomWidth: 1,
      borderColor: C.border,
    },

    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 13,
      backgroundColor: C.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },

    title: {
      flex: 1,
      fontSize: 21,
      fontWeight: '800',
      color: C.text,
    },

    content: {
      padding: 14,
      gap: 14,
      paddingBottom: 30,
    },

    card: {
      backgroundColor: C.surface,
      borderColor: C.border,
      borderWidth: 1,
      borderRadius: 18,
      padding: 16,
      gap: 13,
    },

    heading: {
      color: C.text,
      fontSize: 18,
      fontWeight: '800',
    },

    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },

    body: {
      flexShrink: 1,
      color: C.textSecondary,
      fontSize: 14,
      lineHeight: 22,
    },

    button: {
      backgroundColor: C.header,
      borderRadius: 14,
      minHeight: 52,
      padding: 13,
      flexDirection: 'row',
      gap: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },

    buttonText: {
      color: C.onHeader,
      fontWeight: '700',
      fontSize: 14,
      flexShrink: 1,
      textAlign: 'center',
    },

  });