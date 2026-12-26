import {
  useEffect,
  useRef,
  useState,
} from 'react';

import { usePathname } from 'expo-router';

import {
  AccessibilityInfo,
  Animated,
  AppState,
  Easing,
  Image,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

// ==========================================
// CHRISTMAS IMAGE
// ==========================================

const SANTA = require(
  '../assets/christmas/santa-sleigh.png'
);

// ==========================================
// CONFIGURATION
// ==========================================

// true = Test mode.
// false = Use the configured interval (60 seconds).

const PREVIEW_MODE = false;

const FLIGHT_INTERVAL = 60000;

const FLIGHT_DURATION = 9000;

// ==========================================
// DIFFERENT FLIGHT DIRECTIONS
// ==========================================

const FLIGHT_PATHS = [

  // Upper right to middle left.

  {
    direction: -1,
    startY: 0.08,
    endY: 0.45,
  },

  // Lower left to upper right.

  {
    direction: 1,
    startY: 0.85,
    endY: 0.12,
  },

  // Middle right to lower left.

  {
    direction: -1,
    startY: 0.40,
    endY: 0.90,
  },

  // Upper left to lower right.

  {
    direction: 1,
    startY: 0.10,
    endY: 0.85,
  },

  // Lower right to upper left.

  {
    direction: -1,
    startY: 0.90,
    endY: 0.05,
  },

  // Middle left to middle right.

  {
    direction: 1,
    startY: 0.50,
    endY: 0.35,
  },

];

// ==========================================
// MAIN COMPONENT
// ==========================================

// Allow the decorative overlay only on known top-level navigation screens.
// All assessment, authentication, report, and booking routes are excluded.
const FLIGHT_ROUTES = new Set(['/', '/dashboard', '/government-services']);

export default function SantaFlight() {
  const pathname = usePathname();
  const normalizedPath = pathname.replace(/\/+$/, '') || (pathname === '/' ? '/' : '');
  const allowFlight = FLIGHT_ROUTES.has(normalizedPath);


  const {
    width,
    height,
  } = useWindowDimensions();

  const insets =
    useSafeAreaInsets();

  const spriteWidth =
    Math.min(340, width * 0.85);

  const spriteHeight = 140;

  // Avoid the status bar and bottom navigation.

  const minY = insets.top + 45;

  const maxY = Math.max(

    minY,

    height -
      insets.bottom -
      spriteHeight -
      85,

  );

  const verticalRange =
    maxY - minY;

  // ========================================
  // ANIMATED VALUES
  // ========================================

  const translateX = useRef(

    new Animated.Value(-400),

  ).current;

  const translateY = useRef(

    new Animated.Value(0),

  ).current;

  const progress = useRef(

    new Animated.Value(0),

  ).current;

  const pathIndex = useRef(0);

  const [facesRight, setFacesRight] =
    useState(false);

  const [reduceMotion, setReduceMotion] =
    useState<boolean | null>(null);

  // ========================================
  // ACCESSIBILITY
  // ========================================

  useEffect(() => {

    let active = true;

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
      AccessibilityInfo.addEventListener(

        'reduceMotionChanged',

        setReduceMotion,

      );

    return () => {

      active = false;

      subscription.remove();

    };

  }, []);

  // ========================================
  // CHRISTMAS SEASON
  // ========================================

  const christmasSeason =
    new Date().getMonth() === 11;

  // ========================================
  // FLIGHT ANIMATION
  // ========================================

  useEffect(() => {

    translateX.setValue(
      -spriteWidth - 50,
    );

    if (
      !allowFlight ||
      reduceMotion !== false ||
      (!PREVIEW_MODE && !christmasSeason)
    ) {

      return;

    }

    let timer:
      ReturnType<typeof setTimeout>
      | undefined;

    let animation:
      Animated.CompositeAnimation
      | undefined;

    let disposed = false;

    const interval =
      PREVIEW_MODE
        ? 12000
        : FLIGHT_INTERVAL;

    function stopFlight() {

      if (timer !== undefined) {

        clearTimeout(timer);

        timer = undefined;

      }

      animation?.stop();

      translateX.setValue(
        -spriteWidth - 50,
      );

      progress.setValue(0);

    }

    // ======================================
    // START A NEW FLIGHT
    // ======================================

    function startFlight() {

      if (disposed) return;

      if (
        AppState.currentState === 'background' ||
        AppState.currentState === 'inactive'
      ) {

        return;

      }

      if (
        !PREVIEW_MODE &&
        new Date().getMonth() !== 11
      ) {

        return;

      }

      // Select a different route each time.

      const selectedPath =

        FLIGHT_PATHS[
          pathIndex.current %
          FLIGHT_PATHS.length
        ];

      pathIndex.current += 1;

      // Determine the travel direction.

      const goingRight =
        selectedPath.direction === 1;

      // ====================================
      // START AND END POSITIONS
      // ====================================

      const startX = goingRight

        ? -spriteWidth - 50

        : width + 50;

      const endX = goingRight

        ? width + 50

        : -spriteWidth - 50;

      const startY =

        minY +
        verticalRange *
        selectedPath.startY;

      const endY =

        minY +
        verticalRange *
        selectedPath.endY;

      // ====================================
      // FLIP IMAGE AUTOMATICALLY
      // ====================================

      setFacesRight(goingRight);

      translateX.setValue(startX);

      translateY.setValue(startY);

      progress.setValue(0);

      // ====================================
      // COMBINED DIAGONAL MOVEMENT
      // ====================================

      animation = Animated.parallel([

        Animated.timing(

          translateX,

          {
            toValue: endX,

            duration: FLIGHT_DURATION,

            easing: Easing.linear,

            useNativeDriver:
              Platform.OS !== 'web',

            isInteraction: false,
          },

        ),

        Animated.timing(

          translateY,

          {
            toValue: endY,

            duration: FLIGHT_DURATION,

            easing: Easing.inOut(
              Easing.sin,
            ),

            useNativeDriver:
              Platform.OS !== 'web',

            isInteraction: false,
          },

        ),

        Animated.timing(

          progress,

          {
            toValue: 1,

            duration: FLIGHT_DURATION,

            easing: Easing.linear,

            useNativeDriver:
              Platform.OS !== 'web',

            isInteraction: false,
          },

        ),

      ]);

      animation.start();

      // Schedule the next flight path.

      timer = setTimeout(

        startFlight,

        interval,

      );

    }

    // First flight.

    timer = setTimeout(

      startFlight,

      PREVIEW_MODE
        ? 2000
        : FLIGHT_INTERVAL,

    );

    // ======================================
    // APP BACKGROUND HANDLING
    // ======================================

    const subscription =
      AppState.addEventListener(

        'change',

        state => {

          stopFlight();

          if (state === 'active') {

            timer = setTimeout(

              startFlight,

              PREVIEW_MODE
                ? 2000
                : FLIGHT_INTERVAL,

            );

          }

        },

      );

    return () => {

      disposed = true;

      stopFlight();

      subscription.remove();

    };

  }, [

    width,

    spriteWidth,

    minY,

    verticalRange,

    translateX,

    translateY,

    progress,

    reduceMotion,

    christmasSeason,

    allowFlight,

  ]);

  // ========================================
  // NATURAL FLOATING MOVEMENT
  // ========================================

  const floating =
    progress.interpolate({

      inputRange: [
        0,
        0.2,
        0.4,
        0.6,
        0.8,
        1,
      ],

      outputRange: [
        0,
        -8,
        4,
        -10,
        4,
        0,
      ],

    });

  // ========================================
  // GENTLE TILTING
  // ========================================

  const rotation =
    progress.interpolate({

      inputRange: [
        0,
        0.25,
        0.5,
        0.75,
        1,
      ],

      outputRange: [
        '0deg',
        '-2deg',
        '2deg',
        '-2deg',
        '0deg',
      ],

    });

  // ========================================
  // VISIBILITY
  // ========================================

  if (
    !allowFlight ||
      reduceMotion !== false ||
    (!PREVIEW_MODE && !christmasSeason)
  ) {

    return null;

  }

  // ========================================
  // MAIN CHRISTMAS OVERLAY
  // ========================================

  return (

    <View

      pointerEvents="none"

      accessibilityElementsHidden

      importantForAccessibility={
        'no-hide-descendants'
      }

      style={styles.overlay}

    >

      <Animated.View

        style={[

          styles.flight,

          {
            width: spriteWidth,

            height: spriteHeight,

            transform: [

              {
                translateX,
              },

              {
                translateY: Animated.add(
                  translateY,
                  floating,
                ),
              },

              {
                rotate: rotation,
              },

            ],
          },

        ]}

      >

        <Image

          source={SANTA}

          resizeMode="contain"

          accessible={false}

          style={[

            styles.image,

            {
              transform: [

                {
                  scaleX:
                    facesRight
                      ? -1
                      : 1,
                },

              ],
            },

          ]}

        />

      </Animated.View>

    </View>

  );
}

// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({

  overlay: {

    position: 'absolute',

    top: 0,

    bottom: 0,

    left: 0,

    right: 0,

    zIndex: 99999,

    elevation: 999,

    overflow: 'hidden',

  },

  flight: {

    position: 'absolute',

    top: 0,

    left: 0,

  },

  image: {

    width: '100%',

    height: '100%',

  },

});