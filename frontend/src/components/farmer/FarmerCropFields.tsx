import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme, type ThemeColors } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import type { GrowthStage } from '@/types';
import { FertilizerGlyph, STAGE_ART, useFertilizerCopy, type LocalCopy } from './FertilizerVisuals';

type Props = {
  varietyLabel?: string;
  onSelectVariety: () => void;
  onUnknownVariety: () => void;
  planting: string;
  onPlantingChange: (value: string) => void;
  irrigation: string;
  onIrrigationChange: (value: string) => void;
  season: string;
  onSeasonChange: (value: string) => void;
  stage: GrowthStage | '';
  onStageChange: (value: GrowthStage | '') => void;
  stageError?: string;
};

type IconName = keyof typeof Ionicons.glyphMap;
type PhotoStage = {
  value: GrowthStage;
  title: LocalCopy;
  description: LocalCopy;
  image: string;
  source: string;
  credit: string;
};

// Reference photographs, not an AI diagnosis or a stage-detection model.
// IRRI CC BY-NC-SA photos are for the noncommercial prototype only.
export const FARMER_STAGES: PhotoStage[] = [
  {
    value: 'landPreparation',
    title: ['Preparing the field', 'කුඹුර සකස් කරමින්', 'வயலைத் தயாரித்தல்'],
    description: ['The soil is being prepared. Paddy has not been planted yet.', 'බිම සකස් කරමින් සිටී. තවම වී වපුරා හෝ පැළ සිටුවා නැත.', 'நிலம் தயாரிக்கப்படுகிறது. இன்னும் நெல் விதைக்கப்படவில்லை அல்லது நடப்படவில்லை.'],
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Manual_work_preparing_land_for_rice_cultivation.jpg?width=600',
    source: 'https://commons.wikimedia.org/wiki/File:Manual_work_preparing_land_for_rice_cultivation.jpg',
    credit: 'Bobinson · CC BY-SA 4.0',
  },
  {
    value: 'basal',
    title: ['Just planted or sown', 'අලුතින් වැපිරූ හෝ සිටවූ අවධිය', 'புதிதாக விதைத்த அல்லது நட்ட நிலை'],
    description: ['Recently sown seed or newly planted small seedlings (basal application stage).', 'මෑතකදී වැපිරූ වී හෝ අලුතින් සිටවූ කුඩා පැළ (මූලික පොහොර අවධිය).', 'சமீபத்தில் விதைத்த விதை அல்லது புதிதாக நட்ட சிறு நாற்றுகள் (அடியுர நிலை).'],
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rice_seedlings_after_transplantation_in_rural_Bangladesh.jpg?width=600',
    source: 'https://commons.wikimedia.org/wiki/File:Rice_seedlings_after_transplantation_in_rural_Bangladesh.jpg',
    credit: 'MdRamjanAliWiki · CC BY 4.0',
  },
  {
    value: 'tillering',
    title: ['New shoots growing', 'අලුත් පඳුරු හට ගනිමින්', 'புதிய பக்கத் தண்டுகள் வளரும் நிலை'],
    description: ['Several shoots or stems are growing from the base of the plant.', 'පැළයේ මුල අසලින් අලුත් කඳන් කිහිපයක් හට ගනී.', 'செடியின் அடிப்பகுதியிலிருந்து பல புதிய தண்டுகள் வளர்கின்றன.'],
    image: 'https://live.staticflickr.com/3693/13596634925_7eeb3555bb_m.jpg',
    source: 'https://www.flickr.com/photos/ricephotos/13596634925/',
    credit: 'IRRI · CC BY-NC-SA 2.0',
  },
  {
    value: 'panicleInitiation',
    title: ['Grain head starting inside stem', 'කඳ ඇතුළත කරල සෑදීමට පටන් ගැනීම', 'தண்டுக்குள் கதிர் உருவாகத் தொடங்குதல்'],
    description: ['A tiny grain head begins inside the stem. It is not obvious from outside. Ask an agriculture officer if unsure.', 'කුඩා කරල කඳ තුළ සෑදීමට පටන් ගනී. පිටතින් පහසුවෙන් හඳුනාගත නොහැක. සැක නම් කෘෂිකර්ම නිලධාරියෙකුගෙන් විමසන්න.', 'சிறிய கதிர் தண்டுக்குள் உருவாகிறது. வெளியில் தெளிவாகத் தெரியாது. சந்தேகம் இருந்தால் விவசாய அதிகாரியிடம் கேளுங்கள்.'],
    image: 'https://live.staticflickr.com/3816/13596677233_8d74b906cb_n.jpg',
    source: 'https://www.flickr.com/photos/ricephotos/13596677233/',
    credit: 'IRRI · CC BY-NC-SA 2.0',
  },
  {
    value: 'flowering',
    title: ['Paddy flowering', 'වී මල් පිපෙන අවධිය', 'நெல் பூக்கும் நிலை'],
    description: ['The grain heads have emerged and small flowers are opening.', 'කරල් පිටතට මතු වී කුඩා මල් පිපෙයි.', 'கதிர்கள் வெளியே வந்து சிறிய பூக்கள் மலர்கின்றன.'],
    image: 'https://live.staticflickr.com/3803/13597085474_71ec8f2a7d.jpg',
    source: 'https://www.flickr.com/photos/ricephotos/13597085474/',
    credit: 'IRRI · CC BY-NC-SA 2.0',
  },
];

function dayKey(d: Date) {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
function localDate(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}
function formatted(d: Date, locale: string, opts: Intl.DateTimeFormatOptions) {
  try { return d.toLocaleDateString(locale, opts); }
  catch { return dayKey(d); }
}

// A single compact form with separate, focused pickers.
type Sheet = 'date' | 'water' | 'season';

const STAGE_LABELS: Record<GrowthStage, LocalCopy> = {
  landPreparation: ['Land preparation', 'බිම සකස් කිරීම', 'நிலம் தயாரித்தல்'],
  basal: ['Just planted', 'අලුත් පැළ', 'புதிய நடவு'],
  tillering: ['New shoots', 'පඳුරු හට ගැනීම', 'பக்கத் தண்டுகள்'],
  panicleInitiation: ['Head forming', 'කරල සෑදීම', 'கதிர் உருவாதல்'],
  flowering: ['Flowering', 'මල් පිපීම', 'பூத்தல்'],
};

function CropPhoto({ item }: { item: PhotoStage }) {
  const { colors: C } = useAppTheme();
  const tr = useFertilizerCopy();
  const [failed, setFailed] = useState(false);
  return (
    <View style={{ width: '100%', aspectRatio: 1, maxWidth: 94, borderRadius: 20,
      backgroundColor: C.primaryLight, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      {failed ? <>
        <FertilizerGlyph appearance={STAGE_ART[item.value]} size={38} />
        <Text style={{ color: C.textSecondary, fontSize: 10, textAlign: 'center' }}>
          {tr(['Photo unavailable', 'ඡායාරූපය නොමැත', 'படம் இல்லை'])}
        </Text>
      </> : <Image source={{ uri: item.image }}
        style={{ width: '100%', height: '100%' }}
        contentFit={item.value === 'panicleInitiation' ? 'contain' : 'cover'}
        cachePolicy="disk" transition={180} onError={() => setFailed(true)} accessible={false} />}
    </View>
  );
}

export default function FarmerCropFields(p: Props) {
  const { colors: C } = useAppTheme();
  const tr = useFertilizerCopy();
  const { language } = useTranslation();
  const locale = language === 'si' ? 'si-LK' : language === 'ta' ? 'ta-LK' : 'en-LK';
  const s = useMemo(() => styles(C), [C]);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [showCredits, setShowCredits] = useState(false);
  const [month, setMonth] = useState(() => new Date());
  const [optionalOpen, setOptionalOpen] = useState(true);
  const [unknownVariety, setUnknownVariety] = useState(false);
  const [unknownDate, setUnknownDate] = useState(false);
  const [unknownWater, setUnknownWater] = useState(false);
  const [unknownSeason, setUnknownSeason] = useState(false);
  const [stageHelp, setStageHelp] = useState(false);
  const today = new Date();
  const year = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(year, m, 1).getDay();
  const days = new Date(year, m + 1, 0).getDate();
  const weeks = Math.ceil((first + days) / 7);
  const canNext = year < today.getFullYear() || (year === today.getFullYear() && m < today.getMonth());
  const unknown = tr(['Not sure', 'හරියටම දන්නේ නැහැ', 'உறுதியாகத் தெரியவில்லை']);
  const choose = tr(['Choose', 'තෝරන්න', 'தேர்ந்தெடு']);
  const close = tr(['Close', 'වසන්න', 'மூடு']);
  const waterTitle = tr(['Water supply', 'ජල සැපයුම', 'நீர் வழங்கல்']);
  const seasonTitle = tr(['Cultivation season', 'වගා කන්නය', 'சாகுபடிப் பருவம்']);
  const dateTitle = tr(['Planting date', 'වගා කළ දිනය', 'நடவு தேதி']);
  const waters: { value: string; title: LocalCopy; detail: LocalCopy; icon: IconName }[] = [
    { value: 'irrigated', title: ['Tank, canal or pump', 'වැව, ඇළ හෝ පොම්පය', 'குளம், கால்வாய் அல்லது பம்ப்'], detail: ['Water is supplied to the field.', 'කුඹුරට ජලය සපයනු ලැබේ.', 'வயலுக்கு நீர் வழங்கப்படுகிறது.'], icon: 'water-outline' },
    { value: 'rainfed', title: ['Mostly rainwater', 'වැසි ජලය ප්‍රධානයි', 'பெரும்பாலும் மழைநீர்'], detail: ['The crop depends mainly on rain.', 'වගාව වැස්ස මත රඳා පවතී.', 'பயிர் மழையை நம்பியுள்ளது.'], icon: 'rainy-outline' },
  ];
  const seasons: { value: string; title: LocalCopy; detail: LocalCopy; icon: IconName }[] = [
    { value: 'maha', title: ['Maha', 'මහ කන්නය', 'மகா பருவம்'], detail: ['Maha cultivation season', 'මහ වගා කන්නය', 'மகா சாகுபடிப் பருவம்'], icon: 'rainy-outline' },
    { value: 'yala', title: ['Yala', 'යල කන්නය', 'யால பருவம்'], detail: ['Yala cultivation season', 'යල වගා කන්නය', 'யால சாகுபடிப் பருவம்'], icon: 'sunny-outline' },
  ];
  const selectedWater = waters.find(item => item.value === p.irrigation);
  const selectedSeason = seasons.find(item => item.value === p.season);
  function chooseDate(d: Date) {
    p.onPlantingChange(dayKey(d));
    setUnknownDate(false);
    setSheet(null);
  }
  function openDate() {
    setMonth(p.planting ? localDate(p.planting) : today);
    setSheet('date');
  }
  function openSource(item: PhotoStage) {
    Linking.openURL(item.source).catch(() =>
      Alert.alert(tr(['Unable to open photo source', 'ඡායාරූප මූලාශ්‍රය විවෘත කළ නොහැක', 'பட மூலத்தைத் திறக்க முடியவில்லை'])));
  }
  function field(icon: IconName, label: string, value: string, onPress: () => void) {
    return <Pressable accessibilityRole="button" accessibilityLabel={label + ': ' + value}
      onPress={onPress} style={({ pressed }) => [s.field, pressed && { opacity: .74 }]}>
      <View style={s.icon}><Ionicons name={icon} size={22} color={C.primary} /></View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.caption}>{label}</Text>
        <Text style={s.value}>{value}</Text>
      </View>
      <Ionicons name="chevron-forward" size={19} color={C.textSecondary} />
    </Pressable>;
  }
  function option(icon: IconName, title: string, detail: string, active: boolean, onPress: () => void) {
    return <Pressable accessibilityRole="radio" accessibilityState={{ checked: active }}
      onPress={onPress} style={[s.option, active && s.selected]}>
      <View style={s.icon}><Ionicons name={icon} size={24} color={C.primary} /></View>
      <View style={{ flex: 1, gap: 3 }}><Text style={s.value}>{title}</Text><Text style={s.caption}>{detail}</Text></View>
      <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={23} color={active ? C.primary : C.textSecondary} />
    </Pressable>;
  }
  const dateValue = p.planting
    ? formatted(localDate(p.planting), locale, { day: 'numeric', month: 'short', year: 'numeric' })
    : unknownDate ? unknown : choose;
  const sheetTitle = sheet === 'date' ? dateTitle : sheet === 'water' ? waterTitle : seasonTitle;

  return (
    <View style={{ gap: 13 }}>
      {/* One required question: the selected stage drives the calculation. */}
      <View style={s.card}>
        <View style={s.row}>
          <View style={s.icon}><Ionicons name="leaf-outline" size={23} color={C.primary} /></View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={s.heading}>{tr(['Growth stage', 'වගා අවධිය', 'பயிர் வளர்ச்சி நிலை'])}</Text>
            <Text style={s.caption}>{tr(['Tap the matching photo', 'ගැළපෙන ඡායාරූපය ඔබන්න', 'பொருந்தும் படத்தைத் தொடுங்கள்'])}</Text>
          </View>
        </View>

        <View testID="fertilizer-stage" style={s.photoGrid}>
          {FARMER_STAGES.map(item => {
            const active = p.stage === item.value;
            return (
              <Pressable key={item.value} accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                accessibilityLabel={tr(item.title) + '. ' + tr(item.description)}
                onPress={() => {
                  p.onStageChange(item.value);
                  setStageHelp(false);
                }}
                style={({ pressed }) => [s.photoChoice, pressed && { opacity: .78 }]}>
                <View style={[s.photoIcon, active && s.photoIconActive]}>
                  <CropPhoto item={item} />
                  {active && <View style={s.photoCheck}>
                    <Ionicons name="checkmark-circle" size={23} color={C.primary} />
                  </View>}
                </View>
                <Text style={[s.photoLabel, active && { color: C.primary, fontWeight: '800' }]}>
                  {tr(STAGE_LABELS[item.value])}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {p.stage === 'panicleInitiation' && (
          <Text style={s.caption}>{tr([
            'A tiny grain head forms inside the stem. If unsure, ask an agricultural officer.',
            'කරල කඳ ඇතුළත සෑදෙයි. සැක නම් කෘෂිකර්ම නිලධාරියෙකුගෙන් විමසන්න.',
            'கதிர் தண்டுக்குள் உருவாகும். சந்தேகம் இருந்தால் விவசாய அதிகாரியிடம் கேளுங்கள்.',
          ])}</Text>
        )}
        <View style={s.stageLinks}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: stageHelp }}
            onPress={() => { p.onStageChange(''); setStageHelp(v => !v); }}
            style={s.helpLink}>
            <Ionicons name="help-circle-outline" size={19} color={C.primary} />
            <Text style={s.link}>{tr(['Not sure?', 'හරියටම දන්නේ නැද්ද?', 'உறுதியாகத் தெரியவில்லையா?'])}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showCredits }}
            onPress={() => setShowCredits(v => !v)} style={s.helpLink}>
            <Text style={s.credit}>{tr(['Photo credits', 'ඡායාරූප මූලාශ්‍ර', 'பட மூலங்கள்'])}</Text>
            <Ionicons name={showCredits ? 'chevron-up' : 'chevron-down'} size={14} color={C.textSecondary} />
          </Pressable>
        </View>
        {showCredits && FARMER_STAGES.map(item => (
          <Pressable key={item.value} accessibilityRole="link" onPress={() => openSource(item)} style={s.creditButton}>
            <Text style={s.credit}>{tr(STAGE_LABELS[item.value])}: {item.credit} ↗</Text>
          </Pressable>
        ))}
        {stageHelp && <Text style={s.body}>{tr([
          'Ask an agriculture officer or volunteer to identify the stage before calculating. Do not guess.',
          'අනුමාන නොකර ගණනයට පෙර කෘෂිකර්ම නිලධාරියෙකුගෙන් හෝ ස්වේච්ඡා උපදේශකයෙකුගෙන් විමසන්න.',
          'ஊகிக்காமல் கணக்கிடும் முன் விவசாய அதிகாரி அல்லது தன்னார்வ நிபுணரிடம் கேளுங்கள்.',
        ])}</Text>}
        {!!p.stageError && <Text style={s.error} accessibilityLiveRegion="polite">{p.stageError}</Text>}
      </View>

      {/* Four compact rows, no duplicated headings or repeated cards. */}
      <View style={s.card}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: optionalOpen }}
          onPress={() => setOptionalOpen(v => !v)} style={s.row}>
          <View style={s.icon}><Ionicons name="list-outline" size={23} color={C.primary} /></View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={s.heading}>{tr(['Other crop details', 'අනෙකුත් වගා විස්තර', 'பிற பயிர் விவரங்கள்'])}</Text>
            <Text style={s.caption}>{tr(['Water supply is required for calculation', 'ගණනයට ජල සැපයුම අවශ්‍යයි', 'கணக்கீட்டுக்கு நீர் வழங்கல் தேவை'])}</Text>
          </View>
          <Ionicons name={optionalOpen ? 'chevron-up' : 'chevron-down'} color={C.textSecondary} size={20} />
        </Pressable>
        {optionalOpen && <View style={s.fieldList}>
          {field('leaf-outline', tr(['Paddy variety', 'වී වර්ගය', 'நெல் வகை']),
            p.varietyLabel || (unknownVariety ? unknown : choose), () => {
              setUnknownVariety(false); p.onSelectVariety();
            })}
          {!p.varietyLabel && !unknownVariety && <Pressable accessibilityRole="button" style={s.inline}
            onPress={() => { p.onUnknownVariety(); setUnknownVariety(true); }}>
            <Text style={s.link}>{tr(['I do not know the variety name', 'වී වර්ගයේ නම දන්නේ නැහැ', 'நெல் வகையின் பெயர் தெரியாது'])}</Text>
          </Pressable>}
          <View style={s.divider} />
          {field('calendar-outline', dateTitle, dateValue, openDate)}
          <View style={s.divider} />
          {field('water-outline', waterTitle, selectedWater ? tr(selectedWater.title) : unknownWater ? unknown : choose, () => setSheet('water'))}
          <View style={s.divider} />
          {field('partly-sunny-outline', seasonTitle, selectedSeason ? tr(selectedSeason.title) : unknownSeason ? unknown : choose, () => setSheet('season'))}
        </View>}
      </View>

      {/* One bottom sheet for focused choices, no nested modal. */}
      <Modal visible={sheet !== null} transparent animationType="fade"
        onRequestClose={() => setSheet(null)}>
        <View style={s.backdrop}>
          <SafeAreaView style={s.sheet} edges={['bottom', 'left', 'right']}>
            <View style={s.grip} />
            <View style={s.row}>
              <Text style={[s.heading, { flex: 1 }]}>{sheetTitle}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={close}
                onPress={() => setSheet(null)} style={s.icon}>
                <Ionicons name="close" size={23} color={C.primary} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>
              {sheet === 'water' && <>
                <Text style={s.body}>{tr(['How does your field get water?', 'ඔබේ කුඹුරට ජලය ලැබෙන්නේ කොහොමද?', 'உங்கள் வயலுக்கு எவ்வாறு நீர் கிடைக்கிறது?'])}</Text>
                {waters.map(item => <View key={item.value}>{option(item.icon, tr(item.title), tr(item.detail), p.irrigation === item.value, () => {
                  p.onIrrigationChange(item.value); setUnknownWater(false); setSheet(null);
                })}</View>)}
                {option('help-circle-outline', unknown, tr(['Confirm water supply before calculating', 'ගණනයට පෙර ජල සැපයුම තහවුරු කරන්න', 'கணக்கிடும் முன் நீர் வழங்கலை உறுதிசெய்யவும்']), unknownWater && !p.irrigation, () => {
                  p.onIrrigationChange(''); setUnknownWater(true); setSheet(null);
                })}
              </>}

              {sheet === 'season' && <>
                {seasons.map(item => <View key={item.value}>{option(item.icon, tr(item.title), tr(item.detail), p.season === item.value, () => {
                  p.onSeasonChange(item.value); setUnknownSeason(false); setSheet(null);
                })}</View>)}
                {option('help-circle-outline', unknown, tr(['Skip this question', 'මෙය මඟ හරින්න', 'இதைத் தவிர்']), unknownSeason && !p.season, () => {
                  p.onSeasonChange(''); setUnknownSeason(true); setSheet(null);
                })}
              </>}

              {sheet === 'date' && <>
                <View style={s.row}>
                  <Pressable accessibilityRole="button" accessibilityLabel={tr(['Previous month', 'පෙර මාසය', 'முந்தைய மாதம்'])}
                    style={s.icon} onPress={() => setMonth(new Date(year, m - 1, 1))}>
                    <Ionicons name="chevron-back" size={22} color={C.primary} />
                  </Pressable>
                  <Text style={[s.value, { flex: 1, textAlign: 'center' }]}>
                    {formatted(new Date(year, m, 1), locale, { month: 'long', year: 'numeric' })}
                  </Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={tr(['Next month', 'ඊළඟ මාසය', 'அடுத்த மாதம்'])}
                    disabled={!canNext} accessibilityState={{ disabled: !canNext }} style={[s.icon, !canNext && { opacity: .3 }]}
                    onPress={() => setMonth(new Date(year, m + 1, 1))}>
                    <Ionicons name="chevron-forward" size={22} color={C.primary} />
                  </Pressable>
                </View>
                <View style={s.week}>
                  {Array.from({ length: 7 }, (_, i) => <View key={i} style={s.dayCell}>
                    <Text style={s.caption}>{formatted(new Date(2024, 0, 7 + i), locale, { weekday: 'narrow' })}</Text>
                  </View>)}
                </View>
                {Array.from({ length: weeks }, (_, w) => <View key={w} style={s.week}>
                  {Array.from({ length: 7 }, (_, i) => {
                    const n = w * 7 + i - first + 1;
                    if (n < 1 || n > days) return <View key={i} style={s.dayCell} />;
                    const d = new Date(year, m, n);
                    const disabled = dayKey(d) > dayKey(today);
                    const active = dayKey(d) === p.planting;
                    return <View key={i} style={s.dayCell}>
                      <Pressable accessibilityRole="button" accessibilityLabel={formatted(d, locale, { day: 'numeric', month: 'long', year: 'numeric' })}
                        accessibilityState={{ disabled, selected: active }} disabled={disabled} onPress={() => chooseDate(d)}
                        style={[s.day, active && s.selected, disabled && { opacity: .25 }]}>
                        <Text style={s.value}>{n}</Text>
                      </Pressable>
                    </View>;
                  })}
                </View>)}
                <View style={s.row}>
                  <Pressable accessibilityRole="button" style={s.quick} onPress={() => chooseDate(today)}>
                    <Text style={s.link}>{tr(['Today', 'අද', 'இன்று'])}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" style={s.quick}
                    onPress={() => chooseDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1))}>
                    <Text style={s.link}>{tr(['Yesterday', 'ඊයේ', 'நேற்று'])}</Text>
                  </Pressable>
                </View>
                <Pressable accessibilityRole="button" style={s.quick} onPress={() => {
                  p.onPlantingChange(''); setUnknownDate(true); setSheet(null);
                }}><Text style={s.link}>{tr(['I do not remember the date', 'දිනය මතක නැහැ', 'தேதி நினைவில்லை'])}</Text></Pressable>
              </>}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = (C: ThemeColors) => StyleSheet.create({
  card: { borderWidth: 1, borderColor: C.border, borderRadius: 19, backgroundColor: C.surface, padding: 14, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heading: { color: C.text, fontSize: 18, lineHeight: 26, fontWeight: '800' },
  value: { color: C.text, fontSize: 14, lineHeight: 21, fontWeight: '700' },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 18 },
  body: { color: C.textSecondary, fontSize: 14, lineHeight: 22 },
  link: { color: C.primary, fontSize: 13, lineHeight: 20, fontWeight: '700' },
  credit: { color: C.textSecondary, fontSize: 11, lineHeight: 16 },
  icon: { width: 42, height: 42, borderRadius: 13, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: C.primaryLight, borderColor: C.primary },
  fieldList: { borderWidth: 1, borderColor: C.border, borderRadius: 15, backgroundColor: C.background, overflow: 'hidden' },
  field: { minHeight: 61, flexDirection: 'row', alignItems: 'center', padding: 10, gap: 10 },
  inline: { minHeight: 44, justifyContent: 'center', marginHorizontal: 12, marginLeft: 62 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: C.border, marginHorizontal: 12 },
  option: { minHeight: 64, flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.background },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 8, rowGap: 14, paddingVertical: 4 },
  photoChoice: { width: '30.5%', minHeight: 108, alignItems: 'center', gap: 6 },
  photoIcon: { width: '100%', maxWidth: 102, aspectRatio: 1, padding: 4, borderRadius: 24, backgroundColor: C.background, borderWidth: 2, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  photoIconActive: { borderColor: C.primary, backgroundColor: C.primaryLight },
  photoCheck: { position: 'absolute', top: 0, right: 0, borderRadius: 14, backgroundColor: C.surface, padding: 1 },
  photoLabel: { color: C.text, fontSize: 13, lineHeight: 18, fontWeight: '700', textAlign: 'center' },
  stageLinks: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  helpLink: { flexDirection: 'row', minHeight: 44, alignItems: 'center', gap: 5 },
  creditButton: { minHeight: 34, justifyContent: 'center' },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,.55)' },
  sheet: { backgroundColor: C.surface, borderTopLeftRadius: 25, borderTopRightRadius: 25, maxHeight: '88%', padding: 16, gap: 12 },
  grip: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: C.border },
  week: { flexDirection: 'row', gap: 3 },
  dayCell: { flex: 1, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  day: { width: '100%', minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },
  quick: { flexGrow: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: 11, backgroundColor: C.primaryLight },
  error: { color: C.error, fontSize: 13, lineHeight: 21 },
});