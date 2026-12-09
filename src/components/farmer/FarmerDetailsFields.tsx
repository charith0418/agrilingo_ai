import { StyleSheet, View } from 'react-native';

import { AppInput } from '@/components/common/AppInput';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { SelectField } from '@/components/common/SelectField';
import { useTranslation } from '@/context/LanguageContext';
import { useFormOptions } from '@/hooks/useOptions';
import { spacing } from '@/theme';
import type { FarmerDetailsForm, FieldErrors } from '@/utils/validation';

interface FarmerDetailsFieldsProps {
  values: FarmerDetailsForm;
  errors: FieldErrors<FarmerDetailsForm>;
  onChange: <K extends keyof FarmerDetailsForm>(field: K, value: FarmerDetailsForm[K]) => void;
}

export function FarmerDetailsFields({ values, errors, onChange }: FarmerDetailsFieldsProps) {
  const { t, tError } = useTranslation();
  const options = useFormOptions();

  return (
    <View style={styles.container}>
      <AppInput
        icon="location-outline"
        label={t('register.location')}
        required
        placeholder={t('register.locationPlaceholder')}
        value={values.location}
        onChangeText={(v) => onChange('location', v)}
        error={tError(errors.location)}
        autoCapitalize="words"
        testID="farmer-location"
      />
      <SelectField
        icon="map-outline"
        label={t('register.district')}
        required
        placeholder={t('register.districtPlaceholder')}
        value={values.district}
        options={options.districts}
        onChange={(v) => onChange('district', v)}
        error={tError(errors.district)}
        testID="farmer-district"
      />
      <View style={styles.row}>
        <View style={styles.areaInput}>
          <AppInput
            icon="resize-outline"
            label={t('register.cultivationArea')}
        required
            placeholder={t('register.cultivationAreaPlaceholder')}
            value={values.cultivationArea}
            onChangeText={(v) => onChange('cultivationArea', v)}
            error={tError(errors.cultivationArea)}
            keyboardType="decimal-pad"
            testID="farmer-area"
          />
        </View>
        <View style={styles.unitInput}>
          <SelectField
            label={t('fertilizer.unit')}
            value={values.areaUnit}
            options={options.units}
            onChange={(v) => onChange('areaUnit', v)}
          />
        </View>
      </View>
      <SelectField
        icon="leaf-outline"
        label={t('register.paddyVariety')}
        required
        placeholder={t('register.paddyVarietyPlaceholder')}
        value={values.paddyVariety}
        options={options.varieties}
        onChange={(v) => onChange('paddyVariety', v)}
        error={tError(errors.paddyVariety)}
        testID="farmer-variety"
      />
      <SegmentedControl
        label={t('register.season')}
        options={options.seasons}
        value={values.season}
        onChange={(v) => onChange('season', v)}
      />
      <SegmentedControl
        label={t('register.irrigation')}
        options={options.irrigation}
        value={values.irrigation}
        onChange={(v) => onChange('irrigation', v)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  areaInput: { flex: 3 },
  unitInput: { flex: 2 },
});
