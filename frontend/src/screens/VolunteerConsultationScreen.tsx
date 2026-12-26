import React, {
  useState,
} from 'react';

import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import Ionicons from '@expo/vector-icons/Ionicons';

import {
  useRouter,
  useLocalSearchParams,
} from 'expo-router';

import { StatusBar } from 'expo-status-bar';

import { useAppTheme } from '@/context/ThemeContext';

import { useSession } from '@/context/SessionContext';

import RemoteGuidance from
  '@/components/consultation/RemoteGuidance';

import ConsultationEntryLoader from
  '@/components/consultation/ConsultationEntryLoader';

import {
  useConsultationCopy,
} from '@/components/consultation/consultationCopy';

import {
  getVisitAssessment,
} from '@/services/visitAssessmentDraft';

// ==========================================
// MAIN SCREEN
// ==========================================

export default function VolunteerConsultationScreen() {
  const router = useRouter();

  const {
    dark,
    colors: C,
  } = useAppTheme();

  const tr = useConsultationCopy();

  const { user } = useSession();

  const { draftId } =
    useLocalSearchParams<{
      draftId?: string;
    }>();

  const [opening, setOpening] =
    useState(true);

  // ========================================
  // OPTIONAL FIELD ASSESSMENT
  // ========================================

  const assessment =
    getVisitAssessment(
      typeof draftId === 'string'
        ? draftId
        : undefined,

      user?.id
        ? String(user.id)
        : null
    );

  const photoCount =
    assessment?.survey.points.reduce(
      (total, point) =>
        total + point.photos.length,

      0
    ) ?? 0;

  // ========================================
  // BACK NAVIGATION
  // ========================================

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  // ========================================
  // OPEN FIELD VISIT WHEN NEEDED
  // ========================================

  function openFieldVisit() {
    router.push({
      pathname: '/field-visit-booking',

      params: {
        mode: 'field',

        ...(assessment?.id
          ? {
              draftId: assessment.id,
            }
          : {}),
      },
    });
  }

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[
        styles.screen,
        {
          backgroundColor:
            C.background,
        },
      ]}
    >
      <StatusBar
        style={
          dark ? 'light' : 'dark'
        }
      />

      {/* ==================================
          HEADER
      ================================== */}

      <View
        style={[
          styles.header,
          {
            backgroundColor:
              C.surface,

            borderBottomColor:
              C.border,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr([
            'Go back',
            'ආපසු යන්න',
            'பின்னால் செல்லுங்கள்',
          ])}
          onPress={goBack}
          style={[
            styles.backButton,
            {
              backgroundColor:
                C.primaryLight,
            },
          ]}
        >
          <Ionicons
            name="arrow-back"
            size={23}
            color={C.primary}
          />
        </Pressable>

        <View style={styles.headerText}>
          <Text
            style={[
              styles.headerTitle,
              {
                color: C.text,
              },
            ]}
          >
            {tr([
              'Chat with a Volunteer',
              'දුරකථනයෙන් උපදෙස්',
              'தன்னார்வலருடன் உரையாடல்',
            ])}
          </Text>

          <Text
            style={[
              styles.headerSubtitle,
              {
                color:
                  C.textSecondary,
              },
            ]}
          >
            {tr([
              'Free farming assistance',
              'නොමිලේ ගොවිතැන් උපදෙස්',
              'இலவச விவசாய உதவி',
            ])}
          </Text>
        </View>

        <Ionicons
          name="chatbubbles-outline"
          size={23}
          color={C.primary}
        />
      </View>

      {/* ==================================
          OPENING ANIMATION
      ================================== */}

      {opening ? (
        <ConsultationEntryLoader
          service="remote"
          onDone={() =>
            setOpening(false)
          }
        />
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={
            styles.content
          }
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={
            false
          }
        >
          <RemoteGuidance
            assessmentPhotoCount={
              photoCount
            }

            onFieldVisit={
              openFieldVisit
            }
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({
  screen: {
    flex: 1,

    width: '100%',
  },

  header: {
    flexDirection: 'row',

    alignItems: 'center',

    gap: 12,

    paddingHorizontal: 12,

    paddingVertical: 13,

    borderBottomWidth:
      StyleSheet.hairlineWidth,
  },

  backButton: {
    width: 43,

    height: 43,

    borderRadius: 13,

    alignItems: 'center',

    justifyContent: 'center',
  },

  headerText: {
    flex: 1,

    gap: 3,
  },

  headerTitle: {
    fontSize: 18,

    fontWeight: '800',

    lineHeight: 26,
  },

  headerSubtitle: {
    fontSize: 12,

    lineHeight: 18,
  },

  scroll: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 12,

    paddingTop: 14,

    paddingBottom: 24,
  },
});