import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Animated,
  Easing,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type Props = {
  active?: boolean;

  duration?: number;

  reduceMotion?: boolean;

  style?: StyleProp<ViewStyle>;
};

export default function AnimatedScanFrame({
  active = true,
  duration = 2400,
  reduceMotion = false,
  style,
}: Props) {
  const progress = useRef(
    new Animated.Value(0)
  ).current;

  const pulse = useRef(
    new Animated.Value(0)
  ).current;

  const [height, setHeight] =
    useState(0);

  useEffect(() => {
    if (!active) return;

    if (reduceMotion) {
      progress.setValue(0.5);
      pulse.setValue(0);

      return;
    }

    progress.setValue(0);

    const scanAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration,

          easing:
            Easing.inOut(Easing.sin),

          useNativeDriver: true,
        }),

        Animated.timing(progress, {
          toValue: 0,
          duration,

          easing:
            Easing.inOut(Easing.sin),

          useNativeDriver: true,
        }),
      ])
    );

    const glowAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),

        Animated.timing(pulse, {
          toValue: 0,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    );

    scanAnimation.start();

    glowAnimation.start();

    return () => {
      scanAnimation.stop();

      glowAnimation.stop();
    };
  }, [
    active,
    duration,
    reduceMotion,
    progress,
    pulse,
  ]);

  const translateY =
    progress.interpolate({
      inputRange: [0, 1],

      outputRange: [
        0,
        Math.max(0, height - 24),
      ],
    });

  const cornerOpacity =
    pulse.interpolate({
      inputRange: [0, 1],

      outputRange: [0.7, 1],
    });

  return (
    <View
      pointerEvents="none"

      onLayout={(event) => {
        setHeight(
          event.nativeEvent.layout.height
        );
      }}

      style={[
        styles.frame,
        style,
      ]}
    >
      {/* Four focus corners */}

      <Animated.View
        style={[
          styles.corner,
          styles.topLeft,
          { opacity: cornerOpacity },
        ]}
      />

      <Animated.View
        style={[
          styles.corner,
          styles.topRight,
          { opacity: cornerOpacity },
        ]}
      />

      <Animated.View
        style={[
          styles.corner,
          styles.bottomLeft,
          { opacity: cornerOpacity },
        ]}
      />

      <Animated.View
        style={[
          styles.corner,
          styles.bottomRight,
          { opacity: cornerOpacity },
        ]}
      />

      {/* Moving scanning beam */}

      {active && (
        <Animated.View
          style={[
            styles.scanBeam,

            {
              transform: [
                { translateY },
              ],
            },
          ]}
        >
          <View style={styles.outerGlow} />

          <View style={styles.innerGlow} />

          <View style={styles.beamCore} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'relative',

    overflow: 'hidden',

    width: '100%',

    height: '100%',
  },

  corner: {
    position: 'absolute',

    width: 38,

    height: 38,

    borderColor: '#D6F3BD',

    zIndex: 2,

    shadowColor: '#A7F69B',

    shadowOpacity: 0.65,

    shadowRadius: 6,

    shadowOffset: {
      width: 0,
      height: 0,
    },
  },

  topLeft: {
    top: 0,

    left: 0,

    borderTopWidth: 2.5,

    borderLeftWidth: 2.5,

    borderTopLeftRadius: 13,
  },

  topRight: {
    top: 0,

    right: 0,

    borderTopWidth: 2.5,

    borderRightWidth: 2.5,

    borderTopRightRadius: 13,
  },

  bottomLeft: {
    bottom: 0,

    left: 0,

    borderBottomWidth: 2.5,

    borderLeftWidth: 2.5,

    borderBottomLeftRadius: 13,
  },

  bottomRight: {
    bottom: 0,

    right: 0,

    borderBottomWidth: 2.5,

    borderRightWidth: 2.5,

    borderBottomRightRadius: 13,
  },

  scanBeam: {
    position: 'absolute',

    top: 0,

    left: 0,

    right: 0,

    height: 24,

    justifyContent: 'center',

    alignItems: 'center',
  },

  outerGlow: {
    position: 'absolute',

    height: 24,

    width: '100%',

    backgroundColor:
      'rgba(140,255,139,0.08)',
  },

  innerGlow: {
    position: 'absolute',

    height: 10,

    width: '100%',

    backgroundColor:
      'rgba(140,255,139,0.18)',
  },

  beamCore: {
    height: 2,

    width: '100%',

    borderRadius: 3,

    backgroundColor: '#D1FFBF',

    shadowColor: '#72FF86',

    shadowOpacity: 1,

    shadowRadius: 8,

    shadowOffset: {
      width: 0,
      height: 0,
    },

    elevation: 4,
  },
});