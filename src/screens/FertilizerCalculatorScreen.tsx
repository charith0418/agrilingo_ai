import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppInput } from '@/components/common/AppInput';
import { AppButton } from '@/components/common/AppButton';
import { AppCard } from '@/components/common/AppCard';
import { AppText } from '@/components/common/AppText';
import { StatusMessage } from '@/components/common/StatusMessage';
import { AppScreen } from '@/components/common/AppScreen';
import { AppHeader } from '@/components/common/AppHeader';
import { SelectField } from '@/components/common/SelectField';
import { useTranslation } from '@/context/LanguageContext';
import { useSession, useSignedInUser } from '@/context/SessionContext';
import { useFormOptions } from '@/hooks/useOptions';
import { fertilizerApi } from '@/services/fertilizerApi';
import { isOfflineError } from '@/services/apiError';
import { colors, layout, radius, spacing } from '@/theme';
import type { AreaUnit, GrowthStage } from '@/types';
import { convertArea, formatNumber, parseDecimal } from '@/utils/units';
import { hasErrors, validateArea, type FieldError } from '@/utils/validation';

interface CalculatorErrors {
  area?: FieldError;
  stage?: FieldError;
}

export default function FertilizerCalculatorScreen() {
  const { t, tError, tApiError } = useTranslation();
  const user = useSignedInUser();
  const { profile } = useSession();
  const options = useFormOptions();

  const [area, setArea] = useState('');
  const [unit, setUnit] = useState<AreaUnit>(profile?.areaUnit ?? 'acres');
  const [stage, setStage] = useState<GrowthStage | ''>('');
  const [errors, setErrors] = useState<CalculatorErrors>({});
  const [submitError, setSubmitError] = useState<{ message: string; offline: boolean }>();
  const [calculating, setCalculating] = useState(false);

  const parsedArea = parseDecimal(area);
  const otherUnit: AreaUnit = unit === 'acres' ? 'hectares' : 'acres';
  const showConversion = Number.isFinite(parsedArea) && parsedArea > 0;

  const changeUnit = (next: AreaUnit) => {
    if (next === unit) return;
    if (showConversion) setArea(formatNumber(convertArea(parsedArea, unit, next), 3));
    setUnit(next);
  };

  const applyFarmArea = () => {
    if (!profile) return;
    setArea(String(profile.cultivationArea));
    setUnit(profile.areaUnit);
    setErrors((e) => ({ ...e, area: undefined }));
  };

  const calculate = async () => {
    const areaResult = validateArea(area, unit);
    const nextErrors: CalculatorErrors = {
      area: areaResult.error,
      stage: stage ? undefined : { key: 'validation.selectStage' },
    };
    setErrors(nextErrors);
    if (hasErrors(nextErrors) || areaResult.value === undefined || !stage) return;

    setCalculating(true);
    setSubmitError(undefined);
    try {
      const result = await fertilizerApi.calculateFertilizer({
        farmerId: user.id,
        area: areaResult.value,
        unit,
        stage,
      });
      router.push({ pathname: '/fertilizer-result', params: { id: result.id } });
    } catch (error) {
      setSubmitError({ message: tApiError(error), offline: isOfflineError(error) });
    } finally {
      setCalculating(false);
    }
  };

  return (
    <AppScreen keyboard header={<AppHeader title={t('fertilizer.title')} />}>
      <View style={styles.intro}>
        <View style={styles.introIcon}>
          <Ionicons name="bag-handle-outline" size={28} color={colors.primary} />
        </View>
        <AppText style={styles.flex}>
          <AppText variant="bodyStrong" color={colors.primary}>
            {t('fertilizer.introHighlight')}
          </AppText>{' '}
          {t('fertilizer.intro')}
        </AppText>
      </View>

      <AppCard style={styles.form}>
        <View style={styles.row}>
          <View style={styles.areaInput}>
            <AppInput
              icon="resize-outline"
              label={t('fertilizer.cultivationArea')}
              required
              placeholder={t('fertilizer.areaPlaceholder')}
              value={area}
              onChangeText={(text) => {
                setArea(text);
                if (errors.area) setErrors((e) => ({ ...e, area: undefined }));
              }}
              error={tError(errors.area)}
              keyboardType="decimal-pad"
              returnKeyType="done"
              testID="fertilizer-area"
            />
          </View>
          <View style={styles.unitInput}>
            <SelectField label={t('fertilizer.unit')} required value={unit} options={options.units} onChange={changeUnit} />
          </View>
        </View>

        {showConversion && !errors.area ? (
          <AppText variant="small" color={colors.textSecondary} style={styles.conversion}>
            {t('fertilizer.convertedArea', {
              value: formatNumber(convertArea(parsedArea, unit, otherUnit), 3),
              unit: t(`units.${otherUnit}`),
            })}
          </AppText>
        ) : null}

        {profile ? (
          <Pressable onPress={applyFarmArea} accessibilityRole="button" style={styles.farmLink}>
            <Ionicons name="home-outline" size={18} color={colors.primary} />
            <AppText variant="small" color={colors.primary}>
              {t('fertilizer.useMyFarm', {
                area: formatNumber(profile.cultivationArea),
                unit: t(`units.${profile.areaUnit}`),
              })}
            </AppText>
          </Pressable>
        ) : null}

        <SelectField
          icon="git-branch-outline"
          label={t('fertilizer.growthStage')}
          required
          placeholder={t('fertilizer.growthStagePlaceholder')}
          value={stage}
          options={options.stages}
          onChange={(value) => {
            setStage(value);
            setErrors((e) => ({ ...e, stage: undefined }));
          }}
          error={tError(errors.stage)}
          testID="fertilizer-stage"
        />

        {submitError ? (
          <StatusMessage
            inline
            type={submitError.offline ? 'offline' : 'error'}
            message={submitError.message}
            onDismiss={() => setSubmitError(undefined)}
          />
        ) : null}

        <AppButton
          title={t('fertilizer.calculate')}
          icon="calculator-outline"
          onPress={calculate}
          loading={calculating}
          testID="fertilizer-calculate"
        />
      </AppCard>

      <StatusMessage inline type="warning" message={t('fertilizer.guidelineNote')} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  introIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  areaInput: { flex: 3 },
  unitInput: { flex: 2 },
  conversion: { marginTop: -spacing.sm, marginLeft: spacing.xs },
  farmLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    minHeight: layout.minTouchTarget,
  },
});
