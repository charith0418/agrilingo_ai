import {
  useRouter,
} from 'expo-router';

import {
  Tabs,
} from 'expo-router/js-tabs';

import {
  useAppTheme,
} from '@/context/ThemeContext';

import BottomNavigation, {
  type BottomTab,
} from '@/components/BottomNavigation';

// ==========================================
// FARMER SERVICES NAVIGATION
// ==========================================

export default function TabsLayout() {

  const router = useRouter();

  const { colors } = useAppTheme();

  // ========================================
  // NAVIGATION HANDLER
  // ========================================

  function handleNavigation(
    tab: BottomTab,
  ) {

    switch (tab) {

      // ------------------------------------
      // ORIGINAL MAIN DASHBOARD
      // ------------------------------------

      case 'home':

        router.navigate('/');

        break;

      // ------------------------------------
      // DISEASE DETECTION
      // ------------------------------------

      case 'scan':

        router.navigate('/paddy-check');

        break;

      // ------------------------------------
      // ALL SERVICES MENU
      // ------------------------------------

      case 'services':

        router.navigate({

          pathname: '/',

          params: {
            openServices: '1',
          },

        });

        break;

      // ------------------------------------
      // FARMER HISTORY
      // ------------------------------------

      case 'history':

        router.navigate('/history');

        break;

      // ------------------------------------
      // FARMER PROFILE
      // ------------------------------------

      case 'profile':

        router.navigate('/profile');

        break;

    }

  }

  // ========================================
  // DETERMINE ACTIVE TAB
  // ========================================

  function getActiveTab(
    routeName: string,
  ): BottomTab {

    switch (routeName) {

      case 'dashboard':

        return 'home';

      case 'history':

        return 'history';

      case 'profile':

        return 'profile';

      case 'fertilizer':

      case 'chat':

      default:

        return 'services';

    }
  }

  // ========================================
  // MAIN TAB NAVIGATOR
  // ========================================

  return (

    <Tabs

      screenOptions={{

        headerShown: false,

        sceneStyle: {
          backgroundColor:
            colors.background,
        },

      }}

      tabBar={({ state }) => {

        const currentRoute =
          state.routes[state.index]?.name
          ?? '';

        return (

          <BottomNavigation

            active={
              getActiveTab(currentRoute)
            }

            onSelect={handleNavigation}

          />

        );
      }}

    >

      {/* HOME REDIRECT */}

      <Tabs.Screen
        name="dashboard"
      />

      {/* AI ASSISTANT */}

      <Tabs.Screen
        name="chat"
      />

      {/* FERTILIZER CALCULATOR */}

      <Tabs.Screen
        name="fertilizer"
      />

      {/* DETECTION HISTORY */}

      <Tabs.Screen
        name="history"
      />

      {/* FARMER PROFILE */}

      <Tabs.Screen
        name="profile"
      />

    </Tabs>

  );
}