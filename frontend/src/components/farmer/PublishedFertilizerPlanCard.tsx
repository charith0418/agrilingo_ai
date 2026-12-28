import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { images } from '@/constants/images';
import { useAppTheme, type ThemeColors } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import type { PublishedFertilizerPlan, PublishedFertilizerType } from '@/types/fertilizer';
import { formatNumber } from '@/utils/units';
import { FertilizerItemCard } from './FertilizerItemCard';
import { FERTILIZER_ART, FertilizerGlyph, useFertilizerCopy, type LocalCopy } from './FertilizerVisuals';

export const ZONE_COPY = {
  dryIntermediate: ['Dry / intermediate zone', 'වියළි / අතරමැදි කලාපය', 'உலர் / இடைநிலை வலயம்'],
  wet: ['Wet zone', 'තෙත් කලාපය', 'ஈர வலயம்'],
} as const;
export const WATER_COPY = {
  irrigated: ['Tank, canal or pump', 'වැව, ඇළ හෝ පොම්පය', 'குளம், கால்வாய் அல்லது பம்ப்'],
  rainfed: ['Mostly rainwater', 'වැසි ජලය ප්‍රධානයි', 'பெரும்பாலும் மழைநீர்'],
} as const;
export const FERTILIZER_NAMES: Record<PublishedFertilizerType, LocalCopy> = {
  urea: ['Urea', 'යූරියා', 'யூரியா'],
  tsp: ['TSP', 'ටීඑස්පී', 'டிஎஸ்பி'],
  mop: ['MOP', 'එම්ඕපී', 'எம்ஓபி'],
  zincSulphate: ['Zinc sulphate', 'සින්ක් සල්ෆේට්', 'துத்தநாக சல்பேட்'],
};

const WHOLE = ['Whole-crop fertilizer totals', 'සම්පූර්ණ වගා කාලයට අවශ්‍ය පොහොර', 'முழுப் பயிர் காலத்திற்கான உர அளவுகள்'] as const;
const NOT_SINGLE = ['These totals are not a single application. Confirm the plan with an agriculture officer before applying.', 'මෙම මුළු ප්‍රමාණ එකවර යෙදිය යුතු නොවේ. පොහොර යෙදීමට පෙර නිලධාරියෙකුගෙන් තහවුරු කරගන්න.', 'இந்த மொத்த அளவுகளை ஒரே தடவையில் இட வேண்டாம். உரமிட முன் விவசாய அதிகாரியிடம் உறுதிசெய்யவும்.'] as const;
const SCHEDULE = ['Application schedule', 'පොහොර යෙදීමේ කාලසටහන', 'உரமிடும் கால அட்டவணை'] as const;
const MISSED = ['Planned dates only. Do not combine missed applications or repeat fertilizer already applied.', 'මේවා සැලසුම් කළ දින පමණි. මඟහැරුණු වාර එකවර යෙදීම හෝ යෙදූ පොහොර නැවත යෙදීම නොකරන්න.', 'இவை திட்டமிடப்பட்ட திகதிகள் மட்டுமே. தவறிய உரங்களை ஒன்றாகவோ ஏற்கெனவே இட்ட உரத்தை மீண்டுமோ இட வேண்டாம்.'] as const;

export function PublishedFertilizerPlanCard({ plan, onViewDetails }: { plan: PublishedFertilizerPlan; onViewDetails?: () => void }) {
  const { colors: C } = useAppTheme();
  const { language, t } = useTranslation();
  const tr = useFertilizerCopy();
  const s = useMemo(() => styles(C), [C]);
  const locale = language === 'si' ? 'si-LK' : language === 'ta' ? 'ta-LK' : 'en-LK';
  const dateLabel = (date: string) => new Date(date + 'T00:00:00Z').toLocaleDateString(locale, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <View style={s.wrap}>
      <View style={s.card}>
        <View style={s.row}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={s.title}>{tr(WHOLE)}</Text>
            <Text style={s.body}>{formatNumber(plan.area, 3)} {t(plan.unit === 'acre' ? 'units.acres' : 'units.hectares')}</Text>
            <Text style={s.caption}>{tr(ZONE_COPY[plan.zone])} · {tr(WATER_COPY[plan.irrigation])}</Text>
            <Text style={s.caption}>{plan.maturityMonths} {tr(['months', 'මාස', 'மாதங்கள்'])}</Text>
          </View>
          <Image source={images.fertilizerBags} style={s.image} contentFit="cover" accessible={false} />
        </View>
        <View style={s.notice}><Ionicons name="information-circle-outline" size={24} color={C.warning} /><Text style={s.flexBody}>{tr(NOT_SINGLE)}</Text></View>
        {plan.totals.map(item => <FertilizerItemCard key={item.type} item={item} />)}
      </View>
      <View style={s.card}>
        <View style={s.row}><Ionicons name="calendar-outline" size={25} color={C.primary} /><Text style={[s.title, { flex: 1 }]}>{tr(SCHEDULE)}</Text></View>
        <Text style={s.caption}>{tr(MISSED)}</Text>
        {plan.schedule.map(row => (
          <View key={row.week} style={s.application}>
            <View style={s.row}>
              <View style={s.week}><Text style={s.weekText}>{row.week}</Text></View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={s.label}>{row.week === 0 ? tr(['Basal application', 'මූලික පොහොර යෙදීම', 'அடியுரம்']) : tr(['Week', 'සතිය', 'வாரம்']) + ' ' + row.week}</Text>
                <Text style={s.caption}>{row.plannedDate ? dateLabel(row.plannedDate) : row.daysAfterEstablishment + ' ' + tr(['days after establishment', 'වගා ආරම්භයෙන් පසු දින', 'பயிர் நிறுவிய பின் நாட்கள்'])}</Text>
              </View>
            </View>
            {row.items.map(item => (
              <View key={item.type} style={s.row}>
                <FertilizerGlyph appearance={FERTILIZER_ART[item.type]} size={32} />
                <Text style={s.flexBody}>{tr(FERTILIZER_NAMES[item.type])}</Text>
                <Text style={s.quantity}>{formatNumber(item.quantityKg, 3)} {t('units.kg')}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
      <View style={s.card}>
        <View style={s.row}><Ionicons name="book-outline" color={C.primary} size={24} /><Text style={[s.title, { flex: 1 }]}>{tr(['Agricultural guidance', 'කෘෂිකාර්මික මඟපෙන්වීම', 'விவசாய வழிகாட்டல்'])}</Text></View>
        {plan.guidance.map((line, index) => <View key={index} style={s.row}><Ionicons name="information-circle-outline" color={C.primary} size={19} /><Text style={s.flexBody}>{line}</Text></View>)}
        <View style={s.notice}>
          <Ionicons name="shield-checkmark-outline" color={C.primary} size={23} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={s.label}>{tr(['Published RRDI schedule', 'RRDI ප්‍රකාශිත නිර්දේශය', 'RRDI வெளியிட்ட அட்டவணை'])}</Text>
            <Text style={s.caption}>{plan.source.publisher}</Text>
            <Text style={s.caption}>{plan.source.datasetVersion}</Text>
            <Pressable accessibilityRole="link" onPress={() => Linking.openURL(plan.source.url).catch(() => undefined)}><Text style={s.link}>{tr(['View original source', 'මුල් නිල දත්ත බලන්න', 'அசல் ஆதாரத்தைப் பார்க்கவும்'])}</Text></Pressable>
          </View>
        </View>
        {onViewDetails && <Pressable accessibilityRole="button" onPress={onViewDetails} style={s.notice}><Text style={s.link}>{t('fertilizer.viewDetails')}</Text><Ionicons name="chevron-forward" size={20} color={C.primary} /></Pressable>}
      </View>
    </View>
  );
}
const styles = (C: ThemeColors) => StyleSheet.create({
  wrap: { gap: 14 },
  card: { backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 18, padding: 15, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { color: C.text, fontSize: 19, lineHeight: 27, fontWeight: '800' },
  label: { color: C.text, fontSize: 15, fontWeight: '700' },
  body: { color: C.text, fontSize: 15, lineHeight: 22 },
  flexBody: { flex: 1, color: C.textSecondary, fontSize: 13, lineHeight: 21 },
  caption: { color: C.textSecondary, fontSize: 13, lineHeight: 20 },
  image: { width: 76, height: 76, borderRadius: 15 },
  notice: { backgroundColor: C.background, borderRadius: 13, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  application: { borderColor: C.border, borderWidth: 1, borderRadius: 14, padding: 13, gap: 10 },
  week: { backgroundColor: C.primaryLight, borderRadius: 12, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  weekText: { color: C.primary, fontSize: 20, fontWeight: '800' },
  quantity: { color: C.primary, fontSize: 16, fontWeight: '800' },
  link: { color: C.primary, fontSize: 14, fontWeight: '700', paddingVertical: 5 },
});