import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ImageAsset } from '@/constants/images';
import { colors, layout, radius, spacing } from '@/theme';

interface HeroSheetProps {
  image: ImageAsset;
  aspectRatio: number;
  overlay?: ReactNode;
  children: ReactNode;
}

export function HeroSheet({ image, aspectRatio, overlay, children }: HeroSheetProps) {
  return (
    <View style={styles.root}>
      <View style={[styles.hero, { aspectRatio }]}>
        <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        {overlay}
      </View>
      <View style={styles.sheet}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: { width: '100%', backgroundColor: colors.header },
  sheet: {
    flex: 1,
    marginTop: -radius.xl,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: colors.background,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
});
