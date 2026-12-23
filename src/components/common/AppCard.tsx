
import React from 'react';
import {
  StyleSheet,
  View,
  ViewProps,
} from 'react-native';

import {
  colors,
  radius,
  spacing,
} from '../../constants/theme';

type Props = ViewProps;

export default function AppCard({
  children,
  style,
  ...props
}: Props) {
  return (
    <View
      {...props}
      style={[styles.card, style]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
});
