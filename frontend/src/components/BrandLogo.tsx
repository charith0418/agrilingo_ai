import React from 'react';

import {
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

type Props = {
  dark?: boolean;
  large?: boolean;
  showTagline?: boolean;
};

const GRAINS = [
  { x: 68, y: 10, angle: 45 },
  { x: 58, y: 18, angle: 35 },
  { x: 72, y: 23, angle: 65 },
  { x: 49, y: 28, angle: 25 },
  { x: 61, y: 34, angle: 65 },
  { x: 39, y: 39, angle: 25 },
  { x: 51, y: 44, angle: 55 },

  { x: 38, y: 13, angle: -20 },
  { x: 30, y: 23, angle: -25 },
  { x: 43, y: 24, angle: 35 },
  { x: 24, y: 34, angle: -30 },
  { x: 35, y: 36, angle: 35 },
];

function PaddyEmblem({
  size,
}: {
  size: number;
}) {
  const s = size / 100;

  return (
    <View
      style={[
        styles.emblem,
        {
          width: size,
          height: size,
          borderRadius: 21 * s,
        },
      ]}
    >
      {/* Main paddy stem */}

      <View
        style={{
          position: 'absolute',

          width: 3.4 * s,
          height: 78 * s,

          left: 44 * s,
          top: 13 * s,

          backgroundColor: '#A0CF55',
          borderRadius: 5,

          transform: [
            { rotate: '32deg' },
          ],
        }}
      />

      {/* Secondary paddy stem */}

      <View
        style={{
          position: 'absolute',

          width: 2.7 * s,
          height: 65 * s,

          left: 32 * s,
          top: 18 * s,

          backgroundColor: '#76BA45',
          borderRadius: 5,

          transform: [
            { rotate: '15deg' },
          ],
        }}
      />

      {/* Green leaf on the left */}

      <View
        style={{
          position: 'absolute',

          width: 13 * s,
          height: 44 * s,

          left: 17 * s,
          top: 48 * s,

          backgroundColor: '#79BE44',

          borderTopLeftRadius: 32 * s,
          borderBottomRightRadius: 26 * s,

          transform: [
            { rotate: '-27deg' },
          ],
        }}
      />

      {/* Green leaf on the right */}

      <View
        style={{
          position: 'absolute',

          width: 13 * s,
          height: 47 * s,

          left: 45 * s,
          top: 46 * s,

          backgroundColor: '#A0CE51',

          borderTopRightRadius: 34 * s,
          borderBottomLeftRadius: 30 * s,

          transform: [
            { rotate: '48deg' },
          ],
        }}
      />

      {/* Golden rice grains */}

      {GRAINS.map((grain, index) => (
        <View
          key={index}
          style={{
            position: 'absolute',

            left: grain.x * s,
            top: grain.y * s,

            width: 7 * s,
            height: 15 * s,

            borderRadius: 9 * s,

            backgroundColor:
              index % 2 === 0
                ? '#E9BF4F'
                : '#F3D271',

            transform: [
              {
                rotate: `${grain.angle}deg`,
              },
            ],
          }}
        >
          <View
            style={{
              position: 'absolute',
              top: 2 * s,
              left: 1.5 * s,

              height: 5 * s,
              width: 1.5 * s,

              backgroundColor:
                'rgba(255,255,255,0.45)',

              borderRadius: 2,
            }}
          />
        </View>
      ))}
    </View>
  );
}

export default function BrandLogo({
  dark = false,
  large = false,
  showTagline = true,
}: Props) {
  const { width } = useWindowDimensions();

  const smallScreen = width < 360;

  const emblemSize = large
    ? smallScreen
      ? 69
      : 82
    : smallScreen
      ? 48
      : 57;

  const titleSize = large
    ? smallScreen
      ? 24
      : 29
    : smallScreen
      ? 19
      : 23;

  const textColor = dark
    ? '#FFFFFF'
    : '#123F28';

  const subtitleColor = dark
    ? '#DBE7DB'
    : '#586B5C';

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Govi Saviya AI. Your Smart Crop Health Assistant."
      style={styles.container}
    >
      <PaddyEmblem size={emblemSize} />

      <View style={styles.brandContent}>
        <View style={styles.titleRow}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.brandName,

              {
                color: textColor,
                fontSize: titleSize,
              },
            ]}
          >
            Govi Saviya
          </Text>

          <View style={styles.aiBadge}>
            <Text
              style={[
                styles.aiText,
                {
                  fontSize:
                    titleSize * 0.8,
                },
              ]}
            >
              AI
            </Text>
          </View>
        </View>

        {showTagline && (
          <Text
            style={[
              styles.tagline,
              {
                color: subtitleColor,

                fontSize: large
                  ? 11
                  : 10,
              },
            ]}
          >
            Your Smart Crop Health Assistant
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',

    flexDirection: 'row',

    justifyContent: 'center',

    alignItems: 'center',

    gap: 10,
  },

  emblem: {
    backgroundColor: '#104528',

    borderColor: '#DDBD57',

    borderWidth: 1.5,

    overflow: 'hidden',
  },

  brandContent: {
    flexShrink: 1,

    minWidth: 0,

    justifyContent: 'center',

    gap: 5,
  },

  titleRow: {
    flexDirection: 'row',

    alignItems: 'center',

    gap: 6,
  },

  brandName: {
    fontWeight: '900',

    letterSpacing: -0.6,

    flexShrink: 1,
  },

  aiBadge: {
    backgroundColor: '#E9C45F',

    paddingHorizontal: 8,

    paddingVertical: 3,

    borderRadius: 7,
  },

  aiText: {
    color: '#123E27',

    fontWeight: '900',

    fontStyle: 'italic',
  },

  tagline: {
    fontStyle: 'italic',

    fontWeight: '500',

    lineHeight: 16,
  },
});