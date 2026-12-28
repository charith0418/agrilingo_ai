import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';

const SNOW_COUNT = 28;

// Set true to test outside Christmas dates.
const FORCE_CHRISTMAS = false;

function isChristmasSeason() {
  const now = new Date();

  return (
    now.getMonth() === 11 &&
    now.getDate() >= 24 &&
    now.getDate() <= 26
  );
}

function Snowflake({
  index,
  width,
  height,
}: {
  index: number;
  width: number;
  height: number;
}) {
  const progress = useRef(
    new Animated.Value(0)
  ).current;

  const size = 3 + (index % 5);

  const left =
    ((index * 37 + 11) % 100) *
    width /
    100;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(
          (index % 8) * 300
        ),

        Animated.timing(progress, {
          toValue: 1,

          duration:
            6500 + (index % 7) * 850,

          easing: Easing.linear,

          useNativeDriver: true,

          isInteraction: false,
        }),

        Animated.timing(progress, {
          toValue: 0,

          duration: 0,

          useNativeDriver: true,
        }),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [index, progress]);

  const fall = progress.interpolate({
    inputRange: [0, 1],

    outputRange: [
      -30,
      height + 30,
    ],
  });

  const drift = progress.interpolate({
    inputRange: [0, 0.5, 1],

    outputRange: [
      0,
      14 - (index % 5) * 7,
      25,
    ],
  });

  const opacity = progress.interpolate({
    inputRange: [0, 0.12, 0.88, 1],

    outputRange: [
      0,
      0.75,
      0.75,
      0,
    ],
  });

  return (
    <Animated.View
      style={[
        styles.snowflake,

        {
          left,

          width: size,

          height: size,

          borderRadius: size / 2,

          opacity,

          transform: [
            { translateY: fall },
            { translateX: drift },
          ],
        },
      ]}
    />
  );
}

export default function ChristmasOverlay() {
  const { width, height } =
    useWindowDimensions();

  const [reduceMotion, setReduceMotion] =
    useState(true);

  const enabled =
    FORCE_CHRISTMAS ||
    isChristmasSeason();

  useEffect(() => {
    let active = true;

    AccessibilityInfo
      .isReduceMotionEnabled()
      .then(value => {
        if (active) {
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
      active = false;

      subscription.remove();
    };
  }, []);

  if (!enabled) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"

      style={styles.overlay}
    >
      {/* Animated snowfall */}

      {!reduceMotion &&
        Array.from(
          { length: SNOW_COUNT },
          (_, index) => (
            <Snowflake
              key={index}
              index={index}
              width={width}
              height={height}
            />
          )
        )}

      {/* Small Christmas accent lights */}

      <View style={styles.lights}>
        {Array.from(
          { length: 12 },
          (_, index) => (
            <View
              key={index}

              style={[
                styles.light,

                {
                  backgroundColor: [
                    '#E6BF54',
                    '#E25C5C',
                    '#62BF83',
                  ][index % 3],
                },
              ]}
            />
          )
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,

    zIndex: 9999,

    overflow: 'hidden',
  },

  snowflake: {
    position: 'absolute',

    top: 0,

    backgroundColor: '#FFFFFF',

    borderWidth: 0.5,

    borderColor: '#CBDDD2',

    shadowColor: '#FFFFFF',

    shadowRadius: 4,

    shadowOpacity: 0.5,
  },

  lights: {
    position: 'absolute',

    top: 2,

    left: 14,

    right: 14,

    flexDirection: 'row',

    justifyContent: 'space-between',
  },

  light: {
    width: 5,

    height: 7,

    borderRadius: 4,

    opacity: 0.8,
  },
});