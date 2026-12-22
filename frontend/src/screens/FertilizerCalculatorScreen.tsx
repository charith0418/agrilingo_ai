import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppInput } from '@/components/common/AppInput';
import { AppButton } from '@/components/common/AppButton';
import { AppText } from '@/components/common/AppText';
import { StatusMessage } from '@/components/common/StatusMessage';
import { AppScreen } from '@/components/common/AppScreen';
import { AppHeader } from '@/components/common/AppHeader';
import { FieldError } from '@/components/common/FieldLabel';
import type { IconName } from '@/components/common/icons';
import { SelectField } from '@/components/common/SelectField';
import { FertilizerResultCard } from '@/components/farmer/FertilizerResultCard';
import { images } from '@/constants/images';
import { useTranslation } from '@/context/LanguageContext';
import { useSession, useSignedInUser } from '@/context/SessionContext';
import { useFormOptions } from '@/hooks/useOptions';
import { fertilizerApi } from '@/services/fertilizerApi';
import { isOfflineError } from '@/services/apiError';
import { colors, layout, radius, spacing } from '@/theme';
import type { AreaUnit, FertilizerRecommendation, GrowthStage } from '@/types';
import { isValidRecommendation } from '@/utils/fertilizerCalculator';
import { convertArea, formatNumber, parseDecimal } from '@/utils/units';
import { hasErrors, validateArea, type FieldError as ValidationError } from '@/utils/validation';

interface CalculatorErrors {
  area?: ValidationError;
  stage?: ValidationError;
}

interface FormRowProps {
  icon: IconName;
  label: string;
  children: ReactNode;
}

function FormRow({ icon, label, children }: FormRowProps) {
  return (
    <View style={styles.formRow}>
      <View style={styles.formLabel}>
        <Ionicons name={icon} size={22} color={colors.secondary} />
        <AppText variant="small" style={styles.formLabelText}>
          {label}
        </AppText>
      </View>
      <View style={styles.formControl}>{children}</View>
    </View>
  );
}

function openDetails(id: string): void {
  router.push({ pathname: '/fertilizer-result', params: { id } });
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
  const [result, setResult] = useState<FertilizerRecommendation>();
  const [calculating, setCalculating] = useState(false);

  const areaError = tError(errors.area);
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
    setResult(undefined);
    setSubmitError(undefined);
    try {
      const recommendation = await fertilizerApi.calculateFertilizer({
        farmerId: user.id,
        area: areaResult.value,
        unit,
        stage,
      });
      if (isValidRecommendation(recommendation)) setResult(recommendation);
      else setSubmitError({ message: t('fertilizer.invalidResult'), offline: false });
    } catch (error) {
      setSubmitError({ message: tApiError(error), offline: isOfflineError(error) });
    } finally {
      setCalculating(false);
    }
  };

  return (
    <AppScreen keyboard header={<AppHeader title={t('fertilizer.title')} />} contentStyle={styles.content}>
      <View style={styles.banner}>
        <Image source={images.fertilizerBanner} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        <View style={styles.bannerText}>
          <AppText variant="heading" maxFontSizeMultiplier={1.2} style={styles.strong}>
            {t('fertilizer.bannerTitle')}
          </AppText>
          <AppText variant="caption" maxFontSizeMultiplier={1.2}>
            {t('fertilizer.bannerText')}
          </AppText>
        </View>
      </View>

      <View style={styles.form}>
        <FormRow icon="leaf" label={t('common.crop')}>
          <View style={styles.fixedValue}>
            <AppText>{t('common.paddy')}</AppText>
          </View>
        </FormRow>

        <FormRow icon="grid" label={t('fertilizer.cultivationArea')}>
          <View style={styles.areaRow}>
            <View style={styles.areaInput}>
              <AppInput
                accessibilityLabel={t('fertilizer.cultivationArea')}
                placeholder={t('fertilizer.areaPlaceholder')}
                value={area}
                onChangeText={(text) => {
                  setArea(text);
                  if (errors.area) setErrors((e) => ({ ...e, area: undefined }));
                }}
                invalid={!!areaError}
                keyboardType="decimal-pad"
                returnKeyType="done"
                testID="fertilizer-area"
              />
            </View>
            <View style={styles.unitInput}>
              <SelectField value={unit} options={options.units} onChange={changeUnit} />
            </View>
          </View>
          {areaError ? <FieldError message={areaError} /> : null}
          {showConversion && !errors.area ? (
            <AppText variant="caption" color={colors.textSecondary}>
              {t('fertilizer.convertedArea', {
                value: formatNumber(convertArea(parsedArea, unit, otherUnit), 3),
                unit: t(`units.${otherUnit}`),
              })}
            </AppText>
          ) : null}
          {profile ? (
            <Pressable onPress={applyFarmArea} accessibilityRole="button" style={styles.farmLink}>
              <AppText variant="small" color={colors.primary} style={styles.strong}>
                {t('fertilizer.useMyFarm', {
                  area: formatNumber(profile.cultivationArea),
                  unit: t(`units.${profile.areaUnit}`),
                })}
              </AppText>
            </Pressable>
          ) : null}
        </FormRow>

        <FormRow icon="flower" label={t('fertilizer.growthStage')}>
          <SelectField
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
        </FormRow>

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
          icon="calculator"
          onPress={calculate}
          loading={calculating}
          testID="fertilizer-calculate"
        />

        {result ? <FertilizerResultCard result={result} onViewDetails={() => openDetails(result.id)} /> : null}

        <StatusMessage inline type="warning" message={t('fertilizer.guidelineNote')} />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 0, paddingTop: 0 },
  banner: { width: '100%', aspectRatio: 666 / 246, justifyContent: 'center' },
  bannerText: { width: '58%', paddingLeft: layout.screenPadding, gap: spacing.xs },
  strong: { fontWeight: '700' },
  form: { gap: spacing.lg, paddingHorizontal: layout.screenPadding },
  formRow: { flexDirection: 'row', gap: spacing.md },
  formLabel: {
    flex: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: layout.controlHeight,
    alignSelf: 'flex-start',
  },
  formLabelText: { flex: 1, fontWeight: '600' },
  formControl: { flex: 7, gap: spacing.xs },
  fixedValue: {
    minHeight: layout.controlHeight,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  areaRow: { flexDirection: 'row', gap: spacing.sm },
  areaInput: { flex: 4 },
  unitInput: { flex: 6 },
  farmLink: { minHeight: layout.minTouchTarget, justifyContent: 'center' },
});
