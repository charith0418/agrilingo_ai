import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';

import { AppText } from './AppText';

interface StepperProps {
  steps: readonly string[];
  current: number;
}

const CIRCLE_SIZE = 32;

export function Stepper({ steps, current }: StepperProps) {
  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: steps.length, now: current + 1, text: steps[current] }}>
      {steps.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <Fragment key={label}>
            {index > 0 ? <View style={[styles.line, index <= current && styles.lineActive]} /> : null}
            <View style={styles.step}>
              <View style={[styles.circle, (done || active) && styles.circleActive]}>
                {done ? (
                  <Ionicons name="checkmark" size={18} color={colors.surface} />
                ) : (
                  <AppText variant="bodyStrong" color={active ? colors.surface : colors.textSecondary}>
                    {index + 1}
                  </AppText>
                )}
              </View>
              <AppText variant="caption" align="center" color={active ? colors.primary : colors.textSecondary}>
                {label}
              </AppText>
            </View>
          </Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-start' },
  step: { flex: 1, maxWidth: 104, alignItems: 'center', gap: spacing.xs },
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  circleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  line: { flex: 1, height: 2, marginTop: CIRCLE_SIZE / 2 - 1, backgroundColor: colors.border },
  lineActive: { backgroundColor: colors.primary },
});
