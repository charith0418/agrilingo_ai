import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';

import { AppButton } from '@/components/common/AppButton';
import { AppCard } from '@/components/common/AppCard';
import { AppInput } from '@/components/common/AppInput';
import { AppScreen } from '@/components/common/AppScreen';
import { AppText } from '@/components/common/AppText';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { StatusMessage } from '@/components/common/StatusMessage';
import { BrandHeader } from '@/components/farmer/BrandHeader';
import { appConfig } from '@/constants/config';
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
  const passwordRef = useRef<TextInputInstance>(null);

  const [values, setValues] = useState<LoginRequest>({ contact: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<LoginRequest>>({});
  const [submitError, setSubmitError] = useState<SubmitError>();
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
      await login(values);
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
      <View style={styles.languageRow}>
        <LanguageSelector />
      </View>

      <BrandHeader />

      <AppCard elevated style={styles.form}>
        <AppText variant="heading" align="center">
          {t('auth.loginTitle')}
        </AppText>

        {submitError ? (
          <StatusMessage
            inline
            type={submitError.offline ? 'offline' : 'error'}
            message={submitError.message}
            onDismiss={() => setSubmitError(undefined)}
          />
        ) : null}

        <AppInput
          icon="mail-outline"
          label={t('auth.contactLabel')}
          required
          placeholder={t('auth.contactPlaceholder')}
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
          icon="lock-closed-outline"
          label={t('auth.passwordLabel')}
          required
          placeholder={t('auth.passwordPlaceholder')}
          value={values.password}
          onChangeText={update('password')}
          error={tError(errors.password)}
          isPassword
          autoComplete="password"
          returnKeyType="go"
          onSubmitEditing={handleLogin}
          testID="login-password"
        />

        <Pressable onPress={showForgotPassword} accessibilityRole="button" style={styles.forgot}>
          <AppText variant="small" color={colors.primary}>
            {t('auth.forgotPassword')}
          </AppText>
        </Pressable>

        <AppButton title={t('auth.login')} onPress={handleLogin} loading={submitting} testID="login-submit" />

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <AppText variant="caption" color={colors.textSecondary}>
            {t('common.or')}
          </AppText>
          <View style={styles.divider} />
        </View>

        <AppButton
          title={t('auth.createAccount')}
          icon="person-add-outline"
          variant="outline"
          onPress={() => router.push('/register')}
          testID="login-register"
        />
      </AppCard>

      {appConfig.useMockApi ? (
        <AppText variant="caption" color={colors.textSecondary} align="center">
          {t('auth.demoHint', { contact: DEMO_CREDENTIALS.contact, password: DEMO_CREDENTIALS.password })}
        </AppText>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.lg },
  languageRow: { alignItems: 'flex-end' },
  form: { gap: spacing.lg, padding: spacing.xl },
  forgot: {
    alignSelf: 'flex-end',
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    marginTop: -spacing.sm,
    marginBottom: -spacing.sm,
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
});
