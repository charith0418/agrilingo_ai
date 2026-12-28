import React from 'react';
import { Text, TextProps } from 'react-native';
import { colors, typography } from '../../theme';

type AppTextVariant = keyof typeof typography;

export function AppText({
  variant = 'body',
  style,
  ...props
}: TextProps & { variant?: AppTextVariant }) {
  return (
    <Text
      {...props}
      allowFontScaling
      style={[
        typography[variant],
        { color: colors.text },
        style,
      ]}
    />
  );
}
