import { Stack } from 'expo-router';

import { colors } from '@/theme';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="fertilizer-result" />
      <Stack.Screen name="reports/index" />
      <Stack.Screen name="reports/[id]" />
      <Stack.Screen name="edit-profile" />
    </Stack>
  );
}
