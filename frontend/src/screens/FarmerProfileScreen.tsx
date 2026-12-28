import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, StyleSheet } from 'react-native';

import { AppButton } from '@/components/common/AppButton';
import { AppCard } from '@/components/common/AppCard';
import { AppHeader } from '@/components/common/AppHeader';
import { AppScreen } from '@/components/common/AppScreen';
import { AppText } from '@/components/common/AppText';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { StatusMessage } from '@/components/common/StatusMessage';
import { FarmerProfileCard } from '@/components/farmer/FarmerProfileCard';
import { useTranslation } from '@/context/LanguageContext';
import { useSession } from '@/context/SessionContext';
import { isOfflineError } from '@/services/apiError';
import { colors, spacing } from '@/theme';

export default function FarmerProfileScreen() {
  const { t, tApiError } = useTranslation();
  const { profile, refreshProfile, logout } = useSession();
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<{ message: string; offline: boolean }>();
  const [loggingOut, setLoggingOut] = useState(false);

  const reload = async () => {
    setRefreshing(true);
    setLoadError(undefined);
    try {
      await refreshProfile();
    } catch (error) {
      setLoadError({ message: tApiError(error), offline: isOfflineError(error) });
    } finally {
      setRefreshing(false);
    }
  };

  const doLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } catch {
      setLoggingOut(false);
    }
  };

  const confirmLogout = () => {
    if (Platform.OS === 'web') {
      if (window.confirm(`${t('auth.logout')}?`)) doLogout();
      return;
    }
    Alert.alert(t('auth.logout'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('auth.logout'), style: 'destructive', onPress: doLogout },
    ]);
  };

  const openEditProfile = () => router.push('/edit-profile');

  const editAction = profile
    ? { icon: 'create-outline' as const, onPress: openEditProfile, accessibilityLabel: t('profile.editProfile') }
    : undefined;

  return (
    <AppScreen
      header={<AppHeader title={t('profile.title')} action={editAction} />}
      refreshing={refreshing}
      onRefresh={reload}>
      {!profile ? (
        <StatusMessage
          type={loadError?.offline ? 'offline' : 'error'}
          message={loadError?.message ?? t('profile.loadError')}
          onRetry={reload}
        />
      ) : (
        <>
          <FarmerProfileCard profile={profile} />
          <AppButton
            title={t('profile.editProfile')}
            icon="create-outline"
            onPress={openEditProfile}
            testID="profile-edit"
          />
          <AppCard>
            <AppText variant="heading">{t('profile.appLanguage')}</AppText>
            <LanguageSelector />
          </AppCard>
          <AppButton
            title={t('auth.logout')}
            icon="log-out-outline"
            variant="destructive"
            onPress={confirmLogout}
            loading={loggingOut}
          />
          <AppText variant="caption" color={colors.textSecondary} align="center" style={styles.footer}>
            {t('common.appName')} · {t('common.tagline')}
          </AppText>
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  footer: { marginTop: -spacing.sm },
});
