import { Stack } from 'expo-router';

import {
  useAppTheme,
} from '@/context/ThemeContext';

export default function AppLayout() {

  const { colors } = useAppTheme();

  return (

    <Stack

      screenOptions={{

        headerShown: false,

        animation: 'fade',

        contentStyle: {
          backgroundColor:
            colors.background,
        },

      }}
    >

      {/* FARMER SERVICES */}

      <Stack.Screen
        name="(tabs)"
      />

      {/* FERTILIZER DETAILS */}

      <Stack.Screen
        name="fertilizer-result"
      />

      {/* FARMER REPORTS */}

      <Stack.Screen
        name="reports/index"
      />

      {/* REPORT DETAILS */}

      <Stack.Screen
        name="reports/[id]"
      />

      {/* EDIT FARMER PROFILE */}

      <Stack.Screen
        name="edit-profile"
      />

    </Stack>
  );
}