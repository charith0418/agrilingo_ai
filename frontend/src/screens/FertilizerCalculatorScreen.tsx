import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, ActivityIndicator, Alert, Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FarmerCropFields, { FARMER_STAGES } from '@/components/farmer/FarmerCropFields';
import { FertilizerResultCard } from '@/components/farmer/FertilizerResultCard';
import { FertilizerGlyph, STAGE_ART, useFertilizerCopy, type LocalCopy } from '@/components/farmer/FertilizerVisuals';
import { useTranslation } from '@/context/LanguageContext';
import { useSession, useSignedInUser } from '@/context/SessionContext';
import { useAppTheme, type ThemeColors } from '@/context/ThemeContext';
import { useFormOptions } from '@/hooks/useOptions';
import { calculatePublishedFertilizer } from '@/services/fertilizerApi';
import { FertilizerPlanError } from '@/services/fertilizerPlanApi';
import type { FertilizerZone, FertilizerMaturity } from '@/types/fertilizer';
import { ZONE_COPY, WATER_COPY } from '@/components/farmer/PublishedFertilizerPlanCard';
import type { AreaUnit, FertilizerRecommendation, GrowthStage } from '@/types';
import { convertArea, formatNumber, parseDecimal } from '@/utils/units';
import { hasErrors, validateArea, type FieldError as ValidationError } from '@/utils/validation';

type IconName = keyof typeof Ionicons.glyphMap;
type Step = 1 | 2 | 3 | 4;
type Picker = 'district' | 'variety';
interface CalculatorErrors { area?: ValidationError; stage?: ValidationError }

const STEPS: { icon: IconName; label: LocalCopy }[] = [
  { icon: 'map-outline', label: ['Field', 'ඉඩම', 'வயல்'] },
  { icon: 'leaf-outline', label: ['Crop', 'වගාව', 'பயிர்'] },
  { icon: 'flask-outline', label: ['Soil', 'පස', 'மண்'] },
  { icon: 'clipboard-outline', label: ['Result', 'ප්‍රතිඵල', 'முடிவு'] },
];
const COPY = {
  back: ['Back', 'ආපසු', 'பின்'],
  next: ['Continue', 'ඉදිරියට', 'தொடர்க'],
  field: ['Field details', 'වගා ඉඩමේ විස්තර', 'வயல் விவரங்கள்'],
  crop: ['Cultivation details', 'වගා විස්තර', 'சாகுபடி விவரங்கள்'],
  soil: ['Additional field information', 'අමතර වගා විස්තර', 'கூடுதல் வயல் விவரங்கள்'],
  review: ['Review your calculation', 'ගණනය තහවුරු කරන්න', 'கணக்கீட்டைச் சரிபார்க்கவும்'],
  district: ['District (optional)', 'දිස්ත්‍රික්කය (විකල්ප)', 'மாவட்டம் (விருப்பம்)'],
  variety: ['Paddy variety (optional)', 'වී ප්‍රභේදය (විකල්ප)', 'நெல் வகை (விருப்பம்)'],
  choose: ['Select', 'තෝරන්න', 'தேர்ந்தெடு'],
  search: ['Search', 'සොයන්න', 'தேடுக'],
  none: ['Not selected', 'තෝරා නැත', 'தேர்வு செய்யப்படவில்லை'],
  close: ['Close', 'වසන්න', 'மூடு'],
  unit: ['Area unit', 'වපසරියේ ඒකකය', 'பரப்பளவு அலகு'],
  planting: ['Planting date (optional)', 'වගා කළ දිනය (විකල්ප)', 'நடவு தேதி (விருப்பம்)'],
  irrigation: ['Irrigation (optional)', 'ජල සැපයුම (විකල්ප)', 'நீர்ப்பாசனம் (விருப்பம்)'],
  season: ['Season (optional)', 'වගා කන්නය (විකල්ප)', 'பருவம் (விருப்பம்)'],
  stage: ['Choose your current growth stage.', 'වර්තමාන වර්ධන අවධිය තෝරන්න.', 'தற்போதைய வளர்ச்சி நிலையைக் தேர்ந்தெடுக்கவும்.'],
  scope: ['The published schedule uses area, zone, water supply and crop duration. Planting date adds planned dates. Other details are not used to change rates.', 'නිල වගුව සඳහා වපසරිය, කලාපය, ජල සැපයුම හා වගා කාලය භාවිත වේ. වගා දිනය අනුව සැලසුම් දින පෙන්වයි. අනෙක් විස්තර අනුව ප්‍රමාණ වෙනස් නොවේ.', 'பொது அட்டவணைக்கு பரப்பளவு, வலயம், நீர் வழங்கல் மற்றும் பயிர் காலம் பயன்படுத்தப்படும். நடவு தேதி திட்டத் திகதிகளை வழங்கும். மற்ற விவரங்கள் அளவை மாற்றாது.'],
  zone: ['Growing zone (required)', 'වගා කලාපය (අවශ්‍යයි)', 'வளரும் வலயம் (தேவை)'],
  zoneHelp: ['Confirm the zone with an agricultural officer if unsure. District alone cannot safely determine the recommendation.', 'සැක නම් කලාපය නිලධාරියෙකුගෙන් තහවුරු කරන්න. දිස්ත්‍රික්කය පමණක් අනුව නිර්දේශය තීරණය කළ නොහැක.', 'சந்தேகம் இருந்தால் வலயத்தை விவசாய அதிகாரியிடம் உறுதிசெய்யுங்கள். மாவட்டம் மட்டும் போதாது.'],
  duration: ['Crop duration (required)', 'වගා කාලය (අවශ්‍යයි)', 'பயிர் காலம் (தேவை)'],
  durationHelp: ['Choose the known maturity group, not the current crop age. Ask an officer if unsure.', 'දැනට ගත වූ කාලය නොව වී වර්ගයේ සම්පූර්ණ වගා කාලය තෝරන්න. සැක නම් නිලධාරියෙකුගෙන් විමසන්න.', 'தற்போதைய வயதை அல்ல, நெல் வகையின் முழு வளர்ச்சிக் காலத்தைத் தேர்ந்தெடுக்கவும். சந்தேகம் இருந்தால் அதிகாரியிடம் கேளுங்கள்.'],
  waterRequired: ['Choose the field water supply before continuing.', 'ඉදිරියට යාමට පෙර ජල සැපයුම තෝරන්න.', 'தொடர முன் வயலின் நீர் வழங்கலைத் தேர்ந்தெடுக்கவும்.'],
  unavailable: ['No verified schedule is available for this combination. Confirm with an agricultural officer; no quantities have been estimated.', 'මෙම තේරීම් සඳහා තහවුරු කළ වගුවක් නැත. නිලධාරියෙකුගෙන් විමසන්න. ප්‍රමාණ අනුමාන කර නැත.', 'இந்தத் தேர்வுக்கு சரிபார்க்கப்பட்ட அட்டவணை இல்லை. விவசாய அதிகாரியிடம் கேளுங்கள்; அளவுகள் மதிப்பிடப்படவில்லை.'],
  localOnly: ['Soil results and previous fertilizer details are not used or saved in this version. Discuss them with your officer before applying.', 'මෙම අනුවාදයේ පස් පරීක්ෂණ සහ කලින් යෙදූ පොහොර විස්තර ගණනයට හෝ ගබඩා කිරීමට භාවිත නොවේ. යෙදීමට පෙර නිලධාරියා සමඟ සාකච්ඡා කරන්න.', 'இந்த பதிப்பில் மண் பரிசோதனை மற்றும் முன்பு இட்ட உர விவரங்கள் பயன்படுத்தப்படவோ சேமிக்கப்படவோ இல்லை. உரமிட முன் அதிகாரியுடன் கலந்தாலோசிக்கவும்.'],
  soilQuestion: ['Do you have a soil test?', 'පාංශු පරීක්ෂණ වාර්තාවක් තිබේද?', 'மண் பரிசோதனை அறிக்கை உள்ளதா?'],
  yes: ['Yes', 'ඔව්', 'ஆம்'],
  no: ['No', 'නැත', 'இல்லை'],
  soilNotes: ['Soil test information (optional)', 'පාංශු පරීක්ෂණ තොරතුරු (විකල්ප)', 'மண் பரிசோதனை விவரங்கள் (விருப்பம்)'],
  previous: ['Previously applied fertilizer (optional)', 'මීට පෙර යෙදූ පොහොර (විකල්ප)', 'ஏற்கெனவே பயன்படுத்திய உரம் (விருப்பம்)'],
  checking: ['Preparing your recommendation…', 'නිර්දේශය සකස් කරමින්…', 'பரிந்துரையைத் தயாரிக்கிறது…'],
  offline: ['Connection unavailable', 'සම්බන්ධතාව නොමැත', 'இணைப்பு கிடைக்கவில்லை'],
  failed: ['Unable to calculate', 'ගණනය කළ නොහැක', 'கணக்கிட முடியவில்லை'],
  edit: ['Edit details', 'විස්තර වෙනස් කරන්න', 'விவரங்களை மாற்றவும்'],
  confirm: ['Confirm fertilizer needs with an agricultural officer before application.', 'පොහොර යෙදීමට පෙර කෘෂිකර්ම නිලධාරියෙකුගෙන් තහවුරු කරගන්න.', 'உரமிடுவதற்கு முன் விவசாய அதிகாரியிடம் உறுதிப்படுத்தவும்.'],
} as const;

export default function FertilizerCalculatorScreen() {
  const { t, tError, language } = useTranslation();
  const { colors: C, dark } = useAppTheme();
  const tr = useFertilizerCopy();
  const s = useMemo(() => styles(C), [C]);
  const user = useSignedInUser();
  const { profile } = useSession();
  const options = useFormOptions();
  const [step, setStep] = useState<Step>(1);
  const [area, setArea] = useState('');
  const [unit, setUnit] = useState<AreaUnit>(profile?.areaUnit ?? 'acres');
  const [stage, setStage] = useState<GrowthStage | ''>('');
  const [district, setDistrict] = useState('');
  const [zone, setZone] = useState<FertilizerZone | ''>('');
  const [maturity, setMaturity] = useState<'3' | '3.5' | '4' | ''>('');
  const [variety, setVariety] = useState('');
  const [planting, setPlanting] = useState('');
  const [irrigation, setIrrigation] = useState('');
  const [season, setSeason] = useState('');
  const [picker, setPicker] = useState<Picker | null>(null);
  const [query, setQuery] = useState('');
  const [errors, setErrors] = useState<CalculatorErrors>({});
  const [submitError, setSubmitError] = useState<{ message: string; offline: boolean }>();
  const [result, setResult] = useState<FertilizerRecommendation>();
  const [calculating, setCalculating] = useState(false);
  const running = useRef(false);
  const requestRef = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const entrance = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; requestRef.current?.abort(); };
  }, []);
  useEffect(() => {
    let active = true;
    entrance.setValue(1);
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active || reduced) return;
      entrance.setValue(0);
      Animated.timing(entrance, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', enabled => {
      if (enabled) { entrance.stopAnimation(); entrance.setValue(1); }
    });
    return () => { active = false; entrance.stopAnimation(); subscription.remove(); };
  }, [step, entrance]);

  const parsedArea = parseDecimal(area);
  const otherUnit: AreaUnit = unit === 'acres' ? 'hectares' : 'acres';
  const areaError = tError(errors.area);
  const stageError = tError(errors.stage);
  function clearResult() { setResult(undefined); setSubmitError(undefined); }
  function move(next: Step) {
    if (running.current) return;
    setStep(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function changeUnit(next: AreaUnit) {
    if (next === unit || running.current) return;
    if (Number.isFinite(parsedArea) && parsedArea > 0) {
      // Keep the numeric input parseable without localized thousands separators.
      setArea(String(Number(convertArea(parsedArea, unit, next).toFixed(3))));
    }
    setUnit(next); setErrors(e => ({ ...e, area: undefined })); clearResult();
  }
  function applyFarmArea() {
    if (!profile || running.current) return;
    setArea(String(profile.cultivationArea)); setUnit(profile.areaUnit);
    setErrors(e => ({ ...e, area: undefined })); clearResult();
  }
  function goNext() {
    if (step === 1) {
      const checked = validateArea(area, unit);
      setErrors(e => ({ ...e, area: checked.error }));
      if (checked.value === undefined || checked.error) return;
      if (!zone) { Alert.alert(tr(COPY.zone), tr(COPY.zoneHelp)); return; }
      move(2);
    } else if (step === 2) {
      if (!stage) { setErrors(e => ({ ...e, stage: { key: 'validation.selectStage' } })); return; }
      if (!maturity) { Alert.alert(tr(COPY.duration), tr(COPY.durationHelp)); return; }
      if (irrigation !== 'irrigated' && irrigation !== 'rainfed') { Alert.alert(tr(COPY.failed), tr(COPY.waterRequired)); return; }
      move(3);
    } else if (step === 3) { move(4); }
  }
  function back() {
    if (running.current) return;
    if (step > 1) { move((step - 1) as Step); }
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  }
  async function calculate() {
    if (running.current) return;
    const checked = validateArea(area, unit);
    const next: CalculatorErrors = { area: checked.error, stage: stage ? undefined : { key: 'validation.selectStage' } };
    setErrors(next);
    if (checked.error || checked.value === undefined) { move(1); return; }
    if (hasErrors(next) || !stage) { move(2); return; }
    if (!zone) { move(1); return; }
    if (!maturity || (irrigation !== 'irrigated' && irrigation !== 'rainfed')) { move(2); return; }
    running.current = true; setCalculating(true); clearResult();
    const controller = new AbortController();
    requestRef.current = controller;
    try {
      const recommendation = await calculatePublishedFertilizer({
        area: checked.value, unit: unit === 'acres' ? 'acre' : 'hectare',
        zone, irrigation, maturityMonths: Number(maturity) as FertilizerMaturity,
        plantingDate: planting || null, language,
      }, user.id, stage, controller.signal);
      if (!mounted.current) return;
      setResult(recommendation);
      scroll.current?.scrollTo({ y: 0, animated: false });
    } catch (error) {
      if (mounted.current) {
        const code = error instanceof FertilizerPlanError ? error.code : 'server';
        if (code !== 'cancelled') setSubmitError({
          offline: code === 'network' || code === 'timeout',
          message: code === 'unsupported' ? tr(COPY.unavailable)
            : code === 'config' ? tr(['Backend address is not configured.', 'Backend ලිපිනය සකසා නැත.', 'பின்தள முகவரி அமைக்கப்படவில்லை.'])
            : code === 'validation' ? tr(['Check your field details and area.', 'ඉඩමේ විස්තර සහ වපසරිය පරීක්ෂා කරන්න.', 'வயல் விவரங்களையும் பரப்பளவையும் சரிபார்க்கவும்.'])
            : code === 'network' || code === 'timeout' ? tr(['Check Wi-Fi and the running backend, then retry.', 'Wi-Fi සහ ක්‍රියාත්මක backend එක පරීක්ෂා කර නැවත උත්සාහ කරන්න.', 'Wi-Fi மற்றும் இயங்கும் பின்தளத்தைச் சரிபார்த்து மீண்டும் முயலவும்.'])
            : tr(COPY.failed),
        });
      }
    } finally {
      requestRef.current = null;
      running.current = false;
      if (mounted.current) setCalculating(false);
    }
  }

  const activePickerOptions = picker === 'district' ? options.districts : options.varieties;
  const pickerResults = activePickerOptions.filter(o => o.label.toLowerCase().includes(query.trim().toLowerCase()));
  const selectedDistrict = options.districts.find(o => o.value === district)?.label;
  const selectedVariety = options.varieties.find(o => o.value === variety)?.label;
  function openPicker(name: Picker) { setQuery(''); setPicker(name); }
  function icon(name: IconName) { return <View style={s.icon}><Ionicons name={name} size={23} color={C.primary} /></View>; }
  function helper(message: string) { return <View style={s.notice}><Ionicons name="information-circle-outline" color={C.warning} size={22} /><Text style={s.helper}>{message}</Text></View>; }
  function selection(label: string, value: string | undefined, onPress: () => void) {
    return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.select}>
      <View style={{ flex: 1, gap: 4 }}><Text style={s.caption}>{label}</Text><Text style={s.label}>{value || tr(COPY.choose)}</Text></View>
      <Ionicons name="chevron-down" size={19} color={C.textSecondary} />
    </Pressable>;
  }
  function chips<T extends string>(label: string, list: { value: T; label: string }[], selected: string, choose: (v: T) => void) {
    return <View style={{ gap: 8 }}><Text style={s.label}>{label}</Text><View style={s.chips}>
      {list.map(o => <Pressable accessibilityRole="radio" accessibilityState={{ checked: selected === o.value }} key={o.value}
        onPress={() => choose(o.value)} style={[s.chip, selected === o.value && s.selected]}>
        <Text style={[s.chipText, selected === o.value && { color: C.primary }]}>{o.label}</Text>
        {selected === o.value && <Ionicons name="checkmark-circle" size={17} color={C.primary} />}
      </Pressable>)}
    </View></View>;
  }

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr(COPY.back)} disabled={calculating} onPress={back} style={s.iconButton}>
          <Ionicons name="arrow-back" size={23} color={C.primary} />
        </Pressable>
        <Text style={s.headerTitle}>{t('fertilizer.title')}</Text>
        <Ionicons name="calculator-outline" size={25} color={C.primary} />
      </View>
      <View style={s.progress}>
        {STEPS.map((item, i) => {
          const active = i + 1 === step;
          const done = i + 1 < step;
          return <View key={item.icon} style={s.progressItem} accessible accessibilityLabel={tr(item.label)} accessibilityState={{ selected: active }}>
            <View style={[s.progressCircle, (active || done) && { backgroundColor: C.primaryLight, borderColor: C.primary }]}>
              <Ionicons name={done ? 'checkmark' : item.icon} size={20} color={active || done ? C.primary : C.textSecondary} />
            </View>
            <Text style={[s.progressText, (active || done) && { color: C.primary, fontWeight: '700' }]}>{tr(item.label)}</Text>
          </View>;
        })}
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
          <Animated.View style={{ gap: 14, opacity: entrance, transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
            {step === 1 && <>
              <View style={s.banner}>
                <Image source={require('../assets/fertilizer/fertilizer-calculator-banner.png')} style={s.bannerImage} contentFit="cover" contentPosition="bottom" accessible={false} />
                <View style={s.bannerShade}><Text style={s.bannerTitle}>{t('fertilizer.bannerTitle')}</Text><Text style={s.bannerText}>{t('fertilizer.bannerText')}</Text></View>
              </View>

              <View style={s.card}>
                <View style={s.row}>{icon('map-outline')}<Text style={s.heading}>{tr(COPY.field)}</Text></View>
                <Text style={s.label}>{t('fertilizer.cultivationArea')}</Text>
                <TextInput testID="fertilizer-area" accessibilityLabel={t('fertilizer.cultivationArea')} style={[s.input, !!areaError && { borderColor: C.error }]} value={area}
                  onChangeText={v => { setArea(v); setErrors(e => ({ ...e, area: undefined })); clearResult(); }}
                  placeholder={t('fertilizer.areaPlaceholder')} placeholderTextColor={C.textSecondary} keyboardType="decimal-pad" />
                {!!areaError && <Text style={s.error} accessibilityLiveRegion="polite">{areaError}</Text>}
                {chips(tr(COPY.unit), options.units, unit, changeUnit)}
                {Number.isFinite(parsedArea) && parsedArea > 0 && !areaError && <Text style={s.caption}>{t('fertilizer.convertedArea', { value: formatNumber(convertArea(parsedArea, unit, otherUnit), 3), unit: t(`units.${otherUnit}`) })}</Text>}
                {profile && <Pressable accessibilityRole="button" style={s.farmLink} onPress={applyFarmArea}>
                  <Ionicons name="location-outline" color={C.primary} size={20} /><Text style={s.link}>{t('fertilizer.useMyFarm', { area: formatNumber(profile.cultivationArea), unit: t(`units.${profile.areaUnit}`) })}</Text>
                </Pressable>}
                {selection(tr(COPY.district), selectedDistrict, () => openPicker('district'))}
                {chips<FertilizerZone>(tr(COPY.zone), [
                  { value: 'dryIntermediate', label: tr(ZONE_COPY.dryIntermediate) },
                  { value: 'wet', label: tr(ZONE_COPY.wet) },
                ], zone, v => { setZone(v); clearResult(); })}
                <Text style={s.caption}>{tr(COPY.zoneHelp)}</Text>
              </View>
              {helper(tr(COPY.scope))}
            </>}
            {step === 2 && <>
              <View style={s.card}>
                {chips<'3' | '3.5' | '4'>(tr(COPY.duration), [
                  { value: '3', label: '3 ' + tr(['months', 'මාස', 'மாதங்கள்']) },
                  { value: '3.5', label: '3½ ' + tr(['months', 'මාස', 'மாதங்கள்']) },
                  { value: '4', label: '4 ' + tr(['months', 'මාස', 'மாதங்கள்']) },
                ], maturity, v => { setMaturity(v); clearResult(); })}
                <Text style={s.caption}>{tr(COPY.durationHelp)}</Text>
              </View>
              <FarmerCropFields
                varietyLabel={selectedVariety}
                onSelectVariety={() => openPicker('variety')}
                onUnknownVariety={() => setVariety('')}
                planting={planting}
                onPlantingChange={v => { setPlanting(v); clearResult(); }}
                irrigation={irrigation}
                onIrrigationChange={v => { setIrrigation(v); clearResult(); }}
                season={season}
                onSeasonChange={setSeason}
                stage={stage}
                onStageChange={value => {
                  setStage(value);
                  setErrors(e => ({ ...e, stage: undefined }));
                  clearResult();
                }}
                stageError={stageError}
              />
              {helper(tr(COPY.scope))}
            </>}
            {step === 3 && <>
              <View style={s.card}>
                <View style={s.row}>{icon('flask-outline')}<Text style={s.heading}>{tr(COPY.soil)}</Text></View>
                {helper(tr(COPY.localOnly))}
                {helper(tr(COPY.confirm))}
              </View>
            </>}
            {step === 4 && <>
              {result ? <>
                <FertilizerResultCard result={result} onViewDetails={() => router.push({ pathname: '/fertilizer-result', params: { id: result.id } })} />
                {helper(tr(COPY.confirm))}
              </> : <>
                <View style={s.card}>
                  <View style={s.row}>{icon('clipboard-outline')}<Text style={s.heading}>{tr(COPY.review)}</Text></View>
                  <Text style={s.caption}>{t('fertilizer.cultivationArea')}</Text>
                  <Text style={s.reviewValue}>{formatNumber(parsedArea)} {t(`units.${unit}`)}</Text>
                  {zone && <Text style={s.label}>{tr(ZONE_COPY[zone])}</Text>}
                  {(irrigation === 'irrigated' || irrigation === 'rainfed') && <Text style={s.label}>{tr(WATER_COPY[irrigation])}</Text>}
                  <Text style={s.label}>{maturity} {tr(['months', 'මාස', 'மாதங்கள்'])}</Text>
                  {!!planting && <Text style={s.caption}>{tr(COPY.planting)}: {planting}</Text>}
                  <Text style={s.caption}>{t('fertilizer.growthStage')}</Text>
                  {stage && <View style={s.row}><FertilizerGlyph appearance={STAGE_ART[stage]} /><Text style={s.label}>{tr(FARMER_STAGES.find(item => item.value === stage)!.title)}</Text></View>}

                </View>
                {helper(tr(COPY.scope))}
                {calculating && <View accessibilityLiveRegion="polite" style={[s.card, { alignItems: 'center' }]}><ActivityIndicator size="large" color={C.primary} /><Text style={s.label}>{tr(COPY.checking)}</Text></View>}
                {!!submitError && <View style={s.notice}><Ionicons name={submitError.offline ? 'cloud-offline-outline' : 'alert-circle-outline'} color={C.error} size={22} />
                  <View style={{ flex: 1, gap: 5 }}><Text style={s.label}>{tr(submitError.offline ? COPY.offline : COPY.failed)}</Text><Text style={s.caption}>{submitError.message}</Text></View>
                </View>}
              </>}
            </>}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
      <SafeAreaView edges={['bottom']} style={s.footer}>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: calculating, busy: calculating }} disabled={calculating}
          style={({ pressed }) => [s.primary, (pressed || calculating) && { opacity: .73 }]}
          onPress={step < 4 ? goNext : result ? () => { clearResult(); move(1); } : calculate}>
          {calculating ? <ActivityIndicator color={C.onHeader} /> : <Ionicons name={step < 4 ? 'arrow-forward' : result ? 'create-outline' : 'calculator-outline'} size={22} color={C.onHeader} />}
          <Text style={s.primaryText}>{step < 4 ? tr(COPY.next) : calculating ? tr(COPY.checking) : result ? tr(COPY.edit) : t('fertilizer.calculate')}</Text>
        </Pressable>
      </SafeAreaView>
      <Modal visible={picker !== null} onRequestClose={() => setPicker(null)} animationType="none" transparent>
        <View style={s.modalBackdrop}>
          <SafeAreaView edges={['bottom']} style={s.modalSheet}>
            <View style={s.row}><Text style={s.heading}>{tr(picker === 'district' ? COPY.district : COPY.variety)}</Text><Pressable accessibilityRole="button" accessibilityLabel={tr(COPY.close)} onPress={() => setPicker(null)} style={s.iconButton}><Ionicons name="close" size={24} color={C.primary} /></Pressable></View>
            <TextInput value={query} onChangeText={setQuery} placeholder={tr(COPY.search)} placeholderTextColor={C.textSecondary} accessibilityLabel={tr(COPY.search)} style={s.input} />
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 330 }}>
              <Pressable style={s.pickerRow} onPress={() => { if (picker === 'district') setDistrict(''); else setVariety(''); setPicker(null); }}><Text style={s.label}>{tr(COPY.none)}</Text></Pressable>
              {pickerResults.map(o => <Pressable key={o.value} accessibilityRole="button" style={s.pickerRow} onPress={() => { if (picker === 'district') setDistrict(o.value); else setVariety(o.value); setPicker(null); }}><Text style={s.label}>{o.label}</Text></Pressable>)}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  header: { flexDirection: 'row', alignItems: 'center', padding: 13, gap: 10, borderBottomColor: C.border, borderBottomWidth: 1 },
  iconButton: { width: 44, height: 44, borderRadius: 13, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 21, fontWeight: '800', color: C.text },
  progress: { flexDirection: 'row', padding: 10, gap: 5, backgroundColor: C.surface, borderBottomWidth: 1, borderColor: C.border },
  progressItem: { flex: 1, alignItems: 'center', gap: 5 },
  progressCircle: { width: 38, height: 38, borderRadius: 13, borderWidth: 1, borderColor: C.border, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center' },
  progressText: { color: C.textSecondary, fontSize: 11, textAlign: 'center' },
  content: { padding: 13, paddingBottom: 24 },
  banner: { minHeight: 174, borderRadius: 19, overflow: 'hidden', justifyContent: 'center', backgroundColor: C.header },
  bannerImage: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, width: '100%', height: '100%' },
  bannerShade: { padding: 15, width: '58%', borderTopRightRadius: 17, borderBottomRightRadius: 17, backgroundColor: 'rgba(7,38,26,0.60)', gap: 7 },
  bannerTitle: { color: '#FFFFFF', fontSize: 21, fontWeight: '800' },
  bannerText: { color: '#EDF4E6', fontSize: 13, lineHeight: 21 },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 15, gap: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 43, height: 43, borderRadius: 13, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' },
  heading: { flex: 1, fontSize: 18, fontWeight: '800', color: C.text, lineHeight: 26 },
  caption: { fontSize: 13, color: C.textSecondary, lineHeight: 20 },
  helper: { flex: 1, color: C.textSecondary, fontSize: 13, lineHeight: 21 },
  label: { fontSize: 14, fontWeight: '700', color: C.text, flexShrink: 1 },
  input: { minHeight: 52, padding: 13, borderRadius: 13, borderWidth: 1, borderColor: C.border, backgroundColor: C.background, color: C.text, fontSize: 17 },
  multiline: { minHeight: 85, textAlignVertical: 'top', fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  chip: { flexGrow: 1, minHeight: 47, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: C.border, backgroundColor: C.background, padding: 10, gap: 6 },
  chipText: { fontSize: 14, color: C.text, fontWeight: '600', flexShrink: 1 },
  selected: { borderColor: C.primary, backgroundColor: C.primaryLight },
  farmLink: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  link: { flex: 1, color: C.primary, fontSize: 14, fontWeight: '700' },
  select: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10, borderWidth: 1, borderColor: C.border, borderRadius: 13, minHeight: 56, backgroundColor: C.background },
  stageGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  stage: { width: '48.5%', minHeight: 118, borderWidth: 1, borderColor: C.border, borderRadius: 16, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center', padding: 12, gap: 8 },
  stageText: { textAlign: 'center', color: C.text, fontSize: 13, fontWeight: '700', lineHeight: 19 },
  stageCheck: { position: 'absolute', top: 8, right: 8 },
  notice: { borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 13, backgroundColor: C.surface, flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  error: { fontSize: 13, lineHeight: 20, color: C.error },
  reviewValue: { color: C.primary, fontWeight: '800', fontSize: 25 },
  footer: { paddingHorizontal: 13, paddingTop: 9, paddingBottom: 9, backgroundColor: C.background, borderTopWidth: 1, borderColor: C.border },
  primary: { minHeight: 54, borderRadius: 15, backgroundColor: C.header, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 13, gap: 8 },
  primaryText: { flexShrink: 1, color: C.onHeader, fontWeight: '800', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: C.overlay, justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 17, gap: 13, maxHeight: '85%' },
  pickerRow: { minHeight: 49, justifyContent: 'center', paddingHorizontal: 5, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.border },
});