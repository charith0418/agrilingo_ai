import React, { useEffect, useRef } from 'react';

import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import Ionicons from '@expo/vector-icons/Ionicons';

type Feature =
  | 'detection'
  | 'field'
  | 'fertilizer'
  | 'assistant'
  | 'history'
  | 'reports'
  | 'volunteer'
  | 'profile';

type IconName = keyof typeof Ionicons.glyphMap;

const FEATURES: Record<
  Feature,
  {
    icon: IconName;
    color: string;
    title: string;
    background: string;
  }
> = {
  detection: {
    icon: 'scan-outline',
    color: '#25854B',
    title: 'Analyzing paddy leaf',
    background: '#E0F2DF',
  },

  field: {
    icon: 'location-outline',
    color: '#008778',
    title: 'Preparing field assessment',
    background: '#DFF2EE',
  },

  fertilizer: {
    icon: 'calculator-outline',
    color: '#BA801C',
    title: 'Loading fertilizer calculator',
    background: '#FFF1CD',
  },

  assistant: {
    icon: 'chatbubble-ellipses-outline',
    color: '#8255C7',
    title: 'Preparing AI assistant',
    background: '#EFE5FC',
  },

  history: {
    icon: 'time-outline',
    color: '#287CBF',
    title: 'Loading your history',
    background: '#E1EFFB',
  },

  reports: {
    icon: 'document-text-outline',
    color: '#CA6580',
    title: 'Loading reports',
    background: '#FBE8ED',
  },

  volunteer: {
    icon: 'people-outline',
    color: '#008574',
    title: 'Loading volunteer services',
    background: '#DFF2E9',
  },

  profile: {
    icon: 'person-outline',
    color: '#AC741C',
    title: 'Loading profile',
    background: '#FAEDD7',
  },
};

type Props = {
  feature: Feature;
  message?: string;
};

export default function FeatureLoader({
  feature,
  message,
}: Props) {
  const dark = useColorScheme() === 'dark';

  const config = FEATURES[feature];

  const rotation = useRef(
    new Animated.Value(0)
  ).current;

  const scale = useRef(
    new Animated.Value(1)
  ).current;

  useEffect(() => {
    const rotate = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.09,
          duration: 650,
          useNativeDriver: true,
        }),

        Animated.timing(scale, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );

    rotate.start();

    pulse.start();

    return () => {
      rotate.stop();
      pulse.stop();
    };
  }, [rotation, scale]);

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityLabel={
        message ?? config.title
      }
      style={[
        styles.container,
        {
          backgroundColor: dark
            ? '#101C16'
            : '#F7F8F2',
        },
      ]}
    >
      <View style={styles.animationArea}>
        <Animated.View
          style={[
            styles.ring,
            {
              borderColor: dark
                ? '#34473B'
                : '#DFE7DD',

              borderTopColor: config.color,

              transform: [
                { rotate: spin },
              ],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.iconCircle,
            {
              backgroundColor: config.background,

              transform: [
                { scale },
              ],
            },
          ]}
        >
          <Ionicons
            name={config.icon}
            size={38}
            color={config.color}
          />
        </Animated.View>
      </View>

      <Text
        style={[
          styles.title,
          {
            color: dark
              ? '#F1F6EE'
              : '#173526',
          },
        ]}
      >
        {message ?? config.title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  animationArea: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },

  ring: {
    position: 'absolute',
    width: 116,
    height: 116,
    borderRadius: 58,
    borderWidth: 3,
  },

  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },

  title: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 24,
    textAlign: 'center',
  },
});
