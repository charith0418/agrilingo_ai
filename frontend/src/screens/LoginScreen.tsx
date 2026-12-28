import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';

import { AppButton } from '@/components/common/AppButton';
import { AppInput } from '@/components/common/AppInput';
import { AppScreen } from '@/components/common/AppScreen';
import { AppText } from '@/components/common/AppText';
import { HeroSheet } from '@/components/common/HeroSheet';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { StatusMessage } from '@/components/common/StatusMessage';
import { BrandHeader } from '@/components/farmer/BrandHeader';
import { appConfig } from '@/constants/config';
import { images } from '@/constants/images';
import { useTranslation } from '@/context/LanguageContext';
import { useSession } from '@/context/SessionContext';
import { DEMO_CREDENTIALS } from '@/mocks/farmers';
import { isOfflineError } from '@/services/apiError';
import { colors, layout, spacing } from '@/theme';
import type { LoginRequest } from '@/types';
import { hasErrors, validateLogin, type FieldErrors } from '@/utils/validation';

interface SubmitError {
  message: string;
  offline: boolean;
}

export default function LoginScreen() {
  const { t, tError, tApiError } = useTranslation();
  const { login } = useSession();
  const { fromGovernment } = useLocalSearchParams<{ fromGovernment?: string }>();
  const governmentFlow = fromGovernment === '1';
  const passwordRef = useRef<TextInputInstance>(null);

  const [values, setValues] = useState<LoginRequest>({ contact: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<LoginRequest>>({});
  const [submitError, setSubmitError] = useState<SubmitError>();
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof LoginRequest) => (text: string) => {
    setValues((current) => ({ ...current, [field]: text }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError(undefined);
  };

  const handleLogin = async () => {
    const validation = validateLogin(values);
    setErrors(validation);
    if (hasErrors(validation)) return;

    setSubmitting(true);
    setSubmitError(undefined);
    try {
      await login(values, remember);
      if (governmentFlow) {
        router.replace({ pathname: '/government-service-details', params: { service: 'registration' } } as Href);
      }
    } catch (error) {
      setSubmitError({ message: tApiError(error), offline: isOfflineError(error) });
      setSubmitting(false);
    }
  };

  const showForgotPassword = () => {
    if (Platform.OS === 'web') {
      window.alert(`${t('auth.forgotPasswordTitle')}\n\n${t('auth.forgotPasswordInfo')}`);
    } else {
      Alert.alert(t('auth.forgotPasswordTitle'), t('auth.forgotPasswordInfo'));
    }
  };

  return (
    <AppScreen keyboard edges={['top', 'bottom']} contentStyle={styles.content}>
      <HeroSheet image={images.loginHero} aspectRatio={633 / 366} overlay={<BrandHeader />}>
        <View style={styles.intro}>
          <AppText variant="title" align="center" accessibilityRole="header">
            {t('auth.welcomeBack')}
          </AppText>
          <AppText color={colors.textSecondary} align="center">
            {t('auth.loginSubtitle')}
          </AppText>
        </View>

        {submitError ? (
          <StatusMessage
            inline
            type={submitError.offline ? 'offline' : 'error'}
            message={submitError.message}
            onDismiss={() => setSubmitError(undefined)}
          />
        ) : null}

        <AppInput
          icon="mail"
          accessibilityLabel={t('auth.contactLabel')}
          placeholder={t('auth.contactLabel')}
          value={values.contact}
          onChangeText={update('contact')}
          error={tError(errors.contact)}
          autoCapitalize="none"
          autoComplete="username"
          keyboardType="email-address"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          testID="login-contact"
        />
        <AppInput
          ref={passwordRef}
          icon="lock-closed"
          accessibilityLabel={t('auth.passwordLabel')}
          placeholder={t('auth.passwordLabel')}
          value={values.password}
          onChangeText={update('password')}
          error={tError(errors.password)}
          isPassword
          autoComplete="password"
          returnKeyType="go"
          onSubmitEditing={handleLogin}
          testID="login-password"
        />

        <View style={styles.optionsRow}>
          <Pressable
            onPress={() => setRemember((value) => !value)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: remember }}
            style={styles.option}
            testID="login-remember">
            <Ionicons name={remember ? 'checkbox' : 'square-outline'} size={24} color={colors.primary} />
            <AppText variant="small" style={styles.shrink}>
              {t('auth.rememberMe')}
            </AppText>
          </Pressable>
          <Pressable onPress={showForgotPassword} accessibilityRole="button" style={styles.option}>
            <AppText variant="small" color={colors.primary} align="right" style={[styles.shrink, styles.strong]}>
              {t('auth.forgotPassword')}
            </AppText>
          </Pressable>
        </View>

        <AppButton
          title={t('auth.login')}
          icon="log-in-outline"
          onPress={handleLogin}
          loading={submitting}
          testID="login-submit"
        />

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <AppText variant="small">{t('common.or')}</AppText>
          <View style={styles.divider} />
        </View>

        <AppButton
          title={t('auth.createAccount')}
          icon="person-add"
          variant="secondary"
          onPress={() => {
            if (governmentFlow) {
              router.replace({ pathname: '/register', params: { fromGovernment: '1' } } as Href);
            } else {
              router.push('/register');
            }
          }}
          testID="login-register"
        />

        <LanguageSelector centered />

        {appConfig.useMockApi ? (
          <AppText variant="caption" color={colors.textSecondary} align="center">
            {t('auth.demoHint', { contact: DEMO_CREDENTIALS.contact, password: DEMO_CREDENTIALS.password })}
          </AppText>
        ) : null}
      </HeroSheet>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, gap: 0 },
  intro: { gap: spacing.xs },
  optionsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, marginVertical: -spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: layout.minTouchTarget,
    flexShrink: 1,
  },
  shrink: { flexShrink: 1 },
  strong: { fontWeight: '700' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
});