import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FarmerDetailsFields } from '@/components/farmer/FarmerDetailsFields';
import { AppInput } from '@/components/common/AppInput';
import { AppButton } from '@/components/common/AppButton';
import { StatusMessage } from '@/components/common/StatusMessage';
import { AppScreen } from '@/components/common/AppScreen';
import { AppHeader } from '@/components/common/AppHeader';
import { IconField } from '@/components/common/IconField';
import { images } from '@/constants/images';
import { useTranslation } from '@/context/LanguageContext';
import { useSession } from '@/context/SessionContext';
import { isOfflineError } from '@/services/apiError';
import { colors, spacing } from '@/theme';
import type { FarmerProfile } from '@/types';
import { delay } from '@/utils/async';
import { validateProfile, type FarmerDetailsForm, type FieldErrors, type ProfileForm } from '@/utils/validation';

function toForm(profile: FarmerProfile): ProfileForm {
  return {
    fullName: profile.fullName,
    location: profile.location,
    district: profile.district,
    cultivationArea: String(profile.cultivationArea),
    areaUnit: profile.areaUnit,
    paddyVariety: profile.paddyVariety,
    season: profile.season,
    irrigation: profile.irrigation,
  };
}

export default function EditProfileScreen() {
  const { t, tError, tApiError } = useTranslation();
  const { profile, updateProfile } = useSession();

  const [values, setValues] = useState<ProfileForm | null>(() => (profile ? toForm(profile) : null));
  const [errors, setErrors] = useState<FieldErrors<ProfileForm>>({});
  const [status, setStatus] = useState<{ type: 'error' | 'success' | 'offline'; message: string }>();
  const [saving, setSaving] = useState(false);

  if (!values) {
    return (
      <AppScreen header={<AppHeader title={t('profile.editProfile')} showBack />}>
        <StatusMessage type="error" message={t('profile.loadError')} />
      </AppScreen>
    );
  }

  const update = <K extends keyof ProfileForm>(field: K, value: ProfileForm[K]) => {
    setValues((v) => (v ? { ...v, [field]: value } : v));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
    setStatus(undefined);
  };

  const updateDetails = <K extends keyof FarmerDetailsForm>(field: K, value: FarmerDetailsForm[K]) =>
    update(field, value as ProfileForm[K]);

  const save = async () => {
    const { errors: validation, parsed } = validateProfile(values);
    setErrors(validation);
    if (!parsed) return;

    setSaving(true);
    setStatus(undefined);
    try {
      await updateProfile(parsed);
      setStatus({ type: 'success', message: t('profile.updateSuccess') });
      await delay(700);
      if (router.canGoBack()) router.back();
    } catch (error) {
      setStatus({ type: isOfflineError(error) ? 'offline' : 'error', message: tApiError(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppScreen keyboard edges={['top', 'bottom']} header={<AppHeader title={t('profile.editProfile')} showBack />}>
      <View style={styles.form}>
        <Image source={images.farmerAvatar} style={styles.avatar} contentFit="cover" accessible={false} />
        <IconField icon="person">
          <AppInput
            label={t('register.fullName')}
            required
            placeholder={t('register.fullNamePlaceholder')}
            value={values.fullName}
            onChangeText={(v) => update('fullName', v)}
            error={tError(errors.fullName)}
            autoCapitalize="words"
            testID="edit-name"
          />
        </IconField>
        <FarmerDetailsFields values={values} errors={errors} onChange={updateDetails} />
      </View>
      {status ? <StatusMessage inline type={status.type} message={status.message} /> : null}
      <AppButton title={t('profile.saveChanges')} icon="checkmark" onPress={save} loading={saving} testID="edit-save" />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  avatar: { width: 104, height: 104, borderRadius: 52, alignSelf: 'center', borderWidth: 3, borderColor: colors.primaryLight },
});
