import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAppTheme } from '@/context/ThemeContext';

import {
  ConsultationGraphic,
  type ConsultationService,
} from './ConsultationServicePicker';

import {
  useConsultationCopy,
} from './consultationCopy';

// ==========================================
// TYPES
// ==========================================

type Props = {
  service: ConsultationService;

  onDone: () => void;
};

type VisualProps = {
  service: ConsultationService;

  title: string;
};

// ==========================================
// CONFIGURATION
// ==========================================

const OPENING_DURATION = 1200;

const TRACK_WIDTH = 148;

const BEAM_WIDTH = 58;

// ==========================================
// REDUCED MOTION
// ==========================================

function useReducedMotion() {

  const [
    reduced,
    setReduced,
  ] = useState<boolean | null>(null);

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

      setReduced(
        preference.matches
      );

      const listener = (
        event: MediaQueryListEvent
      ) => {
        setReduced(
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

    AccessibilityInfo
      .isReduceMotionEnabled()

      .then(value => {
        if (active) {
          setReduced(value);
        }
      })

      .catch(() => {
        if (active) {
          setReduced(true);
        }
      });

    const subscription =
      AccessibilityInfo.addEventListener(
        'reduceMotionChanged',

        setReduced
      );

    return () => {

      active = false;

      subscription.remove();
    };

  }, []);

  return reduced;
}

// ==========================================
// REUSABLE PROFESSIONAL LOADING VISUAL
// ==========================================

export function ConsultationLoadingVisual({
  service,
  title,
}: VisualProps) {

  const { colors: C } =
    useAppTheme();

  const reduced =
    useReducedMotion();

  const entrance = useRef(
    new Animated.Value(0)
  ).current;

  const progress = useRef(
    new Animated.Value(0)
  ).current;

  // ========================================
  // ANIMATION
  // ========================================

  useEffect(() => {

    if (reduced !== false) {

      entrance.setValue(1);

      progress.setValue(0.5);

      return;
    }

    entrance.setValue(0);

    progress.setValue(0);

    const reveal = Animated.timing(
      entrance,
      {
        toValue: 1,

        duration: 420,

        easing: Easing.out(
          Easing.cubic
        ),

        useNativeDriver:
          Platform.OS !== 'web',
      }
    );

    const sweep = Animated.loop(
      Animated.timing(
        progress,
        {
          toValue: 1,

          duration: 1250,

          easing:
            Easing.inOut(
              Easing.ease
            ),

          useNativeDriver:
            Platform.OS !== 'web',
        }
      )
    );

    reveal.start();

    sweep.start();

    return () => {

      reveal.stop();

      sweep.stop();
    };

  }, [
    reduced,
    entrance,
    progress,
  ]);

  // ========================================
  // MAIN VISUAL
  // ========================================

  return (

    <View style={styles.visual}>

      {/* Illustration */}

      <Animated.View
        style={{
          opacity:
            entrance.interpolate({
              inputRange: [0, 1],

              outputRange: [
                0.45,
                1,
              ],
            }),

          transform: [
            {
              translateY:
                entrance.interpolate({
                  inputRange: [0, 1],

                  outputRange: [12, 0],
                }),
            },
          ],
        }}
      >

        <View
          style={[
            styles.outerCircle,
            {
              backgroundColor:
                C.primaryLight,

              borderColor:
                C.border,
            },
          ]}
        >

          <ConsultationGraphic

            service={service}

            size={100}

          />

        </View>

      </Animated.View>

      {/* Loading title */}

      <Animated.View
        style={{
          opacity: entrance,
        }}
      >

        <Text
          accessibilityLiveRegion="polite"

          style={[
            styles.title,
            {
              color: C.text,
            },
          ]}
        >

          {title}

        </Text>

      </Animated.View>

      {/* Moving loading line */}

      <View
        accessible={false}

        style={[
          styles.track,
          {
            backgroundColor:
              C.border,
          },
        ]}
      >

        <Animated.View
          style={[
            styles.beam,

            {
              backgroundColor:
                C.primary,

              transform: [
                {
                  translateX:
                    progress.interpolate({
                      inputRange: [
                        0,
                        1,
                      ],

                      outputRange: [
                        -BEAM_WIDTH,
                        TRACK_WIDTH,
                      ],
                    }),
                },
              ],
            },
          ]}
        />

      </View>

    </View>

  );
}

// ==========================================
// FEATURE ENTRY TRANSITION
// ==========================================

export default function ConsultationEntryLoader({
  service,
  onDone,
}: Props) {

  const { colors: C } =
    useAppTheme();

  const tr =
    useConsultationCopy();

  const reduced =
    useReducedMotion();

  const doneRef =
    useRef(onDone);

  const completed =
    useRef(false);

  doneRef.current = onDone;

  // ========================================
  // COMPLETE OPENING
  // ========================================

  useEffect(() => {

    function finish() {

      if (completed.current) {
        return;
      }

      completed.current = true;

      doneRef.current();
    }

    if (reduced === true) {

      finish();

      return;
    }

    const timer = setTimeout(
      finish,
      OPENING_DURATION
    );

    return () => {

      clearTimeout(timer);
    };

  }, [reduced]);

  // ========================================
  // TRANSLATED TITLE
  // ========================================

  const title =
    service === 'remote'

      ? tr([
          'Opening volunteer chat',

          'උපදේශක කතාබහ විවෘත කරමින්',

          'ஆலோசகர் உரையாடல் திறக்கப்படுகிறது',
        ])

      : tr([
          'Preparing field visit booking',

          'ක්ෂේත්‍ර හමුව සකස් කරමින්',

          'வயல் வருகை முன்பதிவு தயாராகிறது',
        ]);

  // ========================================
  // MAIN CONTAINER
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

      <ConsultationLoadingVisual

        service={service}

        title={title}

      />

    </View>

  );
}

// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({

  container: {
    flex: 1,

    width: '100%',

    minHeight: 340,

    alignItems: 'center',

    justifyContent: 'center',

    paddingVertical: 40,

    paddingHorizontal: 20,
  },

  visual: {
    width: '100%',

    alignItems: 'center',

    justifyContent: 'center',

    paddingVertical: 22,

    gap: 22,
  },

  outerCircle: {
    width: 124,

    height: 124,

    borderRadius: 62,

    alignItems: 'center',

    justifyContent: 'center',

    borderWidth: 1,
  },

  title: {
    fontSize: 16,

    fontWeight: '700',

    lineHeight: 24,

    textAlign: 'center',
  },

  track: {
    width: TRACK_WIDTH,

    height: 4,

    borderRadius: 2,

    overflow: 'hidden',
  },

  beam: {
    width: BEAM_WIDTH,

    height: 4,

    borderRadius: 2,
  },

});