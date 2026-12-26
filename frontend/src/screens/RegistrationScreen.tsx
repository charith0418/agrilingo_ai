import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';

import { FarmerDetailsFields } from '@/components/farmer/FarmerDetailsFields';
import { AppInput } from '@/components/common/AppInput';
import { AppButton } from '@/components/common/AppButton';
import { AppText } from '@/components/common/AppText';
import { StatusMessage } from '@/components/common/StatusMessage';
import { AppCard } from '@/components/common/AppCard';
import { HeroSheet } from '@/components/common/HeroSheet';
import { InfoRow } from '@/components/common/InfoRow';
import { AppScreen } from '@/components/common/AppScreen';
import { AppHeader } from '@/components/common/AppHeader';
import { Stepper } from '@/components/common/Stepper';
import { getDistrictName } from '@/constants/districts';
import { images } from '@/constants/images';
import { useTranslation } from '@/context/LanguageContext';
import { useSession } from '@/context/SessionContext';
import { EMPTY_FARMER_FORM, useRegistrationDraft, type RegistrationDraft } from '@/hooks/useRegistrationDraft';
import { isOfflineError } from '@/services/apiError';
import { colors, layout, spacing } from '@/theme';
import type { AccountDetails, FarmerDetails } from '@/types';
import {
  hasErrors,
  validateAccount,
  validateFarmerDetails,
  type FarmerDetailsForm,
  type FieldErrors,
} from '@/utils/validation';
import { formatNumber } from '@/utils/units';

type Step = 0 | 1 | 2;

const EMPTY_ACCOUNT: AccountDetails = { fullName: '', contact: '', password: '', confirmPassword: '' };

export default function RegistrationScreen() {
  const { t } = useTranslation();
  const { draft, loaded, save, clear } = useRegistrationDraft();

  if (!loaded) {
    return (
      <AppScreen header={<AppHeader title={t('register.title')} showBack />}>
        <StatusMessage type="loading" />
      </AppScreen>
    );
  }
  return <RegistrationFlow initialDraft={draft} saveDraft={save} clearDraft={clear} />;
}

interface RegistrationFlowProps {
  initialDraft: RegistrationDraft | null;
  saveDraft: (draft: RegistrationDraft) => void;
  clearDraft: () => Promise<void>;
}

function RegistrationFlow({ initialDraft, saveDraft, clearDraft }: RegistrationFlowProps) {
  const { t, tError, tApiError, language } = useTranslation();
  const { register } = useSession();
  const { fromGovernment } = useLocalSearchParams<{ fromGovernment?: string }>();
  const governmentFlow = fromGovernment === '1';

  const [step, setStep] = useState<Step>(0);
  const [account, setAccount] = useState<AccountDetails>(() => ({ ...EMPTY_ACCOUNT, ...initialDraft?.account }));
  const [farmer, setFarmer] = useState<FarmerDetailsForm>(() => initialDraft?.farmer ?? EMPTY_FARMER_FORM);
  const [parsedFarmer, setParsedFarmer] = useState<FarmerDetails>();
  const [accountErrors, setAccountErrors] = useState<FieldErrors<AccountDetails>>({});
  const [farmerErrors, setFarmerErrors] = useState<FieldErrors<FarmerDetailsForm>>({});
  const [submitError, setSubmitError] = useState<{ message: string; offline: boolean }>();
  const [submitting, setSubmitting] = useState(false);

  const contactRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    saveDraft({ account: { fullName: account.fullName, contact: account.contact }, farmer });
  }, [account.fullName, account.contact, farmer, saveDraft]);

  const goBack = () => {
    if (step > 0) {
      setStep((s) => (s - 1) as Step);
      setSubmitError(undefined);
      return true;
    }
    router.back();
    return true;
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => (step > 0 ? goBack() : false));
    return () => sub.remove();
  });

  const updateAccount = (field: keyof AccountDetails) => (text: string) => {
    setAccount((a) => ({ ...a, [field]: text }));
    if (accountErrors[field]) setAccountErrors((e) => ({ ...e, [field]: undefined }));
  };

  const updateFarmer = <K extends keyof FarmerDetailsForm>(field: K, value: FarmerDetailsForm[K]) => {
    setFarmer((f) => ({ ...f, [field]: value }));
    if (farmerErrors[field]) setFarmerErrors((e) => ({ ...e, [field]: undefined }));
  };

  const nextFromAccount = () => {
    const errors = validateAccount(account);
    setAccountErrors(errors);
    if (!hasErrors(errors)) setStep(1);
  };

  const nextFromFarmer = () => {
    const { errors, parsed } = validateFarmerDetails(farmer);
    setFarmerErrors(errors);
    if (parsed) {
      setParsedFarmer(parsed);
      setStep(2);
    }
  };

  const confirm = async () => {
    if (!parsedFarmer) return;
    setSubmitting(true);
    setSubmitError(undefined);
    try {
      await register({
        account: { fullName: account.fullName, contact: account.contact, password: account.password },
        farmer: parsedFarmer,
      });
      // Registration has already succeeded. A local draft cleanup error
      // must not prevent returning to the requested public service.
      try {
        await clearDraft();
      } catch (error) {
        console.warn('[registration] Could not clear local draft', error);
      }
      if (governmentFlow) {
        router.replace({ pathname: '/government-service-details', params: { service: 'registration' } } as Href);
      }
    } catch (error) {
      setSubmitError({ message: tApiError(error), offline: isOfflineError(error) });
      setSubmitting(false);
    }
  };

  const steps = [t('register.stepAccount'), t('register.stepFarmerDetails'), t('register.stepComplete')];

  return (
    <AppScreen
      keyboard
      edges={['top', 'bottom']}
      contentStyle={step === 0 ? styles.heroContent : undefined}
      header={<AppHeader title={t('register.title')} showBack onBack={goBack} />}>
      {step === 0 ? (
        <HeroSheet image={images.registerHero} aspectRatio={636 / 258}>
          <View style={styles.intro}>
            <AppText variant="title" align="center">
              {t('register.createAccount')}
            </AppText>
            <AppText color={colors.textSecondary} align="center">
              {t('register.subtitle')}
            </AppText>
          </View>
          <Stepper steps={steps} current={step} />
          <AppInput
            icon="person"
            accessibilityLabel={t('register.fullName')}
            placeholder={t('register.fullName')}
            value={account.fullName}
            onChangeText={updateAccount('fullName')}
            error={tError(accountErrors.fullName)}
            autoCapitalize="words"
            autoComplete="name"
            returnKeyType="next"
            onSubmitEditing={() => contactRef.current?.focus()}
            testID="register-name"
          />
          <AppInput
            ref={contactRef}
            icon="mail"
            accessibilityLabel={t('auth.contactLabel')}
            placeholder={t('auth.contactLabel')}
            value={account.contact}
            onChangeText={updateAccount('contact')}
            error={tError(accountErrors.contact)}
            autoCapitalize="none"
            keyboardType="email-address"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            testID="register-contact"
          />
          <AppInput
            ref={passwordRef}
            icon="lock-closed"
            accessibilityLabel={t('auth.passwordLabel')}
            placeholder={t('auth.passwordLabel')}
            value={account.password}
            onChangeText={updateAccount('password')}
            error={tError(accountErrors.password)}
            hint={t('register.passwordHint')}
            isPassword
            autoComplete="new-password"
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
            testID="register-password"
          />
          <AppInput
            ref={confirmRef}
            icon="lock-closed"
            accessibilityLabel={t('register.confirmPassword')}
            placeholder={t('register.confirmPassword')}
            value={account.confirmPassword}
            onChangeText={updateAccount('confirmPassword')}
            error={tError(accountErrors.confirmPassword)}
            isPassword
            autoComplete="new-password"
            returnKeyType="next"
            onSubmitEditing={nextFromAccount}
            testID="register-confirm"
          />
          <AppButton title={t('common.next')} icon="person-add" onPress={nextFromAccount} testID="register-next-1" />
          <Pressable onPress={() => {
            if (governmentFlow) {
              router.replace({ pathname: '/login', params: { fromGovernment: '1' } } as Href);
            } else {
              router.back();
            }
          }} accessibilityRole="link" style={styles.link}>
            <AppText variant="small" color={colors.primary} align="center" style={styles.strong}>
              {t('register.haveAccount')}
            </AppText>
          </Pressable>
        </HeroSheet>
      ) : (
        <Stepper steps={steps} current={step} />
      )}

      {step === 1 ? (
        <View style={styles.section}>
          <AppText variant="heading">{t('register.farmerDetails')}</AppText>
          <FarmerDetailsFields values={farmer} errors={farmerErrors} onChange={updateFarmer} />
          <AppButton title={t('common.next')} onPress={nextFromFarmer} testID="register-next-2" />
        </View>
      ) : null}

      {step === 2 && parsedFarmer ? (
        <View style={styles.section}>
          <AppText variant="heading">{t('register.summaryTitle')}</AppText>
          <AppText color={colors.textSecondary}>{t('register.summaryInfo')}</AppText>
          {submitError ? (
            <StatusMessage
              inline
              type={submitError.offline ? 'offline' : 'error'}
              message={submitError.message}
              onDismiss={() => setSubmitError(undefined)}
            />
          ) : null}
          <AppCard style={styles.summary}>
            <InfoRow icon="person" label={t('register.fullName')} value={account.fullName.trim()} />
            <InfoRow icon="mail" label={t('auth.contactLabel')} value={account.contact.trim()} />
            <InfoRow
              icon="location"
              label={t('profile.location')}
              value={`${parsedFarmer.location}, ${getDistrictName(parsedFarmer.district, language)}`}
            />
            <InfoRow
              icon="grid"
              label={t('register.cultivationArea')}
              value={`${formatNumber(parsedFarmer.cultivationArea)} ${t(`units.${parsedFarmer.areaUnit}`)}`}
            />
            <InfoRow icon="leaf" label={t('register.paddyVariety')} value={parsedFarmer.paddyVariety} />
            <InfoRow
              icon="partly-sunny"
              last
              label={t('register.season')}
              value={`${t(`seasons.${parsedFarmer.season}`)} · ${t(`irrigation.${parsedFarmer.irrigation}`)}`}
            />
          </AppCard>
          <AppButton
            title={t('register.confirm')}
            icon="checkmark-circle-outline"
            onPress={confirm}
            loading={submitting}
            testID="register-confirm-submit"
          />
          <AppButton title={t('common.back')} variant="secondary" onPress={goBack} disabled={submitting} />
        </View>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  heroContent: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 },
  intro: { gap: spacing.xs },
  strong: { fontWeight: '700' },
  section: { gap: spacing.lg },
  summary: { gap: 0, paddingVertical: spacing.xs },
  link: { minHeight: layout.minTouchTarget, justifyContent: 'center' },
});