import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import type { DemoRequest } from '@/services/volunteerWorkspaceDemo';
import { completedVisits, samplePaymentSummary, type DemoPayment } from '@/services/volunteerAccountDemo';

type Copy = readonly [string,string,string];
type Filter = 'all' | 'pending' | 'received' | 'unrecorded';
type Props = {
  requests: DemoRequest[];
  payments: DemoPayment[];
  onRecord: (id: string, amount: number) => boolean;
  onReceive: (id: string) => boolean;
};
const T = {
  title: ['Earnings overview', 'ආදායම් සාරාංශය', 'வருமானக் கண்ணோட்டம்'],
  demo: ['Practice amounts only · LKR', 'ආදර්ශ මුදල් පමණි · රුපියල්', 'மாதிரி தொகைகள் மட்டும் · ரூபாய்'],
  received: ['Sample received', 'ආදර්ශ ලැබීම්', 'மாதிரி பெறப்பட்டது'],
  pending: ['Sample pending', 'ආදර්ශ පොරොත්තු', 'மாதிரி நிலுவை'],
  unrecorded: ['Not recorded', 'වාර්තා කර නැත', 'பதிவு செய்யப்படவில்லை'],
  completed: ['Completed visits', 'අවසන් හමුවීම්', 'முடிந்த வருகைகள்'],
  free: ['Online consultations are free', 'මාර්ගගත උපදේශන නොමිලේ', 'இணைய ஆலோசனை இலவசம்'],
  all: ['All', 'සියල්ල', 'அனைத்தும்'],
  history: ['Field visit payment history', 'කුඹුරු හමු ගෙවීම් ඉතිහාසය', 'வயல் வருகை கட்டண வரலாறு'],
  farmer: ['Sample farmer', 'ආදර්ශ ගොවියා', 'மாதிரி விவசாயி'],
  noRecords: ['No matching completed visits', 'ගැළපෙන අවසන් හමුවීම් නැත', 'பொருந்தும் முடிந்த வருகைகள் இல்லை'],
  noAmount: ['No amount assigned', 'මුදලක් නියම කර නැත', 'தொகை நிர்ணயிக்கப்படவில்லை'],
  record: ['Add sample payment', 'ආදර්ශ ගෙවීම එක් කරන්න', 'மாதிரி கட்டணத்தைச் சேர்க்கவும்'],
  mark: ['Simulate payment received', 'ගෙවීම ලැබුණු බව ආදර්ශයෙන් සලකන්න', 'கட்டணம் பெற்றதாக மாதிரியாகக் குறிக்கவும்'],
  explain: ['No official visit fee has been set. Test amounts do not represent actual fees, transfers or income.', 'නිල හමුවීම් ගාස්තුවක් නියම කර නැත. පරීක්ෂණ මුදල් සැබෑ ගාස්තු, හුවමාරු හෝ ආදායම් නොවේ.', 'அதிகாரப்பூர்வ வருகைக் கட்டணம் நிர்ணயிக்கப்படவில்லை. சோதனை தொகைகள் உண்மையான கட்டணம், பரிமாற்றம் அல்லது வருமானம் அல்ல.'],
  amount: ['Test amount in rupees', 'පරීක්ෂණ මුදල රුපියල්වලින්', 'சோதனைத் தொகை ரூபாயில்'],
  amountHint: ['Enter a fictional whole-rupee amount', 'කල්පිත පූර්ණ රුපියල් මුදලක් ඇතුළත් කරන්න', 'கற்பனை முழு ரூபாய் தொகையை உள்ளிடவும்'],
  save: ['Save sample as pending', 'ආදර්ශය පොරොත්තු ලෙස සුරකින්න', 'மாதிரியை நிலுவையாகச் சேமிக்கவும்'],
  confirm: ['Confirm practice receipt?', 'ආදර්ශ ලැබීම තහවුරු කරන්නද?', 'பயிற்சி பெறுதலை உறுதிசெய்யவா?'],
  confirmBody: ['Only the fictional record is updated. No real payment is made or verified.', 'කල්පිත වාර්තාව පමණක් වෙනස් වේ. සැබෑ ගෙවීමක් හෝ තහවුරු කිරීමක් සිදු නොවේ.', 'கற்பனை பதிவு மட்டுமே புதுப்பிக்கப்படும். உண்மையான கட்டணம் செலுத்தவோ சரிபார்க்கவோ இல்லை.'],
  cancel: ['Cancel', 'අවලංගු කරන්න', 'ரத்துசெய்'],
  close: ['Close', 'වසන්න', 'மூடவும்'],
  error: ['Enter a valid sample amount or select an eligible visit.', 'වලංගු ආදර්ශ මුදලක් යොදන්න හෝ සුදුසු හමුවක් තෝරන්න.', 'செல்லுபடியாகும் மாதிரி தொகையை உள்ளிடவும் அல்லது தகுதியான வருகையைத் தேர்வுசெய்யவும்.'],
} as const;
const money = (n: number) => 'LKR ' + n.toLocaleString('en-LK');

export default function VolunteerEarningsScreen({ requests, payments, onRecord, onReceive }: Props) {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const tr = (v: Copy) => v[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C, dark), [C, dark]);
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const summary = samplePaymentSummary(requests, payments);
  const rows = completedVisits(requests).map(r => ({ r, payment: payments.find(p => p.requestId === r.id) }));
  const visible = rows.filter(({ payment }) => filter === 'all' || (payment?.status ?? 'unrecorded') === filter);
  const validAmount = /^\d+$/.test(amount.trim()) && Number(amount) > 0 && Number(amount) <= 1000000;
  function close() { setSelected(null); setAmount(''); }
  function save() {
    if (!selected || !validAmount) return;
    if (onRecord(selected, Number(amount))) { close(); setFilter('all'); }
    else Alert.alert(tr(T.error));
  }
  function confirm(id: string) {
    Alert.alert(tr(T.confirm), tr(T.confirmBody), [
      { text: tr(T.cancel), style: 'cancel' },
      { text: tr(T.mark), onPress: () => { if (!onReceive(id)) Alert.alert(tr(T.error)); } },
    ]);
  }
  return <View style={{ gap: 13 }}>
    <LinearGradient colors={['#174F36','#103D2B']} style={s.hero}>
      <View style={s.row}>
        <View style={{ flex: 1, gap: 5 }}><Text style={s.heroTitle}>{tr(T.title)}</Text><Text style={s.heroCaption}>{tr(T.demo)}</Text></View>
        <View style={s.heroIcon}><Ionicons name="wallet-outline" size={35} color="#F0D18B"/></View>
      </View>
      <Text style={s.heroCaption}>{tr(T.received)}</Text><Text style={s.heroAmount}>{money(summary.received)}</Text>
      <View style={s.heroRow}><View style={{ flex: 1, gap: 4 }}><Text style={s.heroCaption}>{tr(T.pending)}</Text><Text style={s.heroSmall}>{money(summary.pending)}</Text></View><View style={{ flex: 1, gap: 4 }}><Text style={s.heroCaption}>{tr(T.completed)}</Text><Text style={s.heroSmall}>{summary.completed}</Text></View></View>
    </LinearGradient>
    <View style={s.card}><View style={s.row}><Ionicons name="chatbubbles-outline" size={23} color={C.primary}/><Text style={[s.label, { flex: 1 }]}>{tr(T.free)}</Text></View><Text style={s.caption}>{tr(T.explain)}</Text></View>
    <Text style={s.heading}>{tr(T.history)}</Text>
    <View style={s.filters}>{(['all','pending','received','unrecorded'] as Filter[]).map(f => <Pressable key={f} accessibilityRole="tab" accessibilityState={{ selected: filter === f }} style={[s.filter, filter === f && { backgroundColor: C.primaryLight }]} onPress={() => setFilter(f)}><Text style={[s.caption, { textAlign: 'center', fontWeight: '800', color: filter === f ? C.primary : C.textSecondary }]}>{tr(T[f])}</Text></Pressable>)}</View>
    {!visible.length && <View style={s.empty}><Ionicons name="receipt-outline" size={39} color={C.textSecondary}/><Text style={s.caption}>{tr(T.noRecords)}</Text></View>}
    {visible.map(({ r, payment }) => <View key={r.id} style={s.card}>
      <View style={s.row}>
        <View style={s.icon}><Ionicons name="receipt-outline" size={23} color={C.primary}/></View><View style={{ flex: 1, gap: 3 }}><Text style={s.label}>{tr(T.farmer)} {r.farmer}</Text><Text style={s.caption}>{r.id}</Text></View>
        <Text style={[s.status, { color: payment?.status === 'received' ? C.primary : dark ? '#FFD38D' : '#805710', backgroundColor: payment?.status === 'received' ? C.primaryLight : dark ? '#453720' : '#F9EDD1' }]}>{tr(T[payment?.status ?? 'unrecorded'])}</Text>
      </View>
      <Text style={s.heading}>{payment ? money(payment.amountLkr) : tr(T.noAmount)}</Text>
      {payment && <Text style={s.caption}>{new Date(payment.receivedAt ?? payment.createdAt).toLocaleDateString(language === 'si' ? 'si-LK' : language === 'ta' ? 'ta-LK' : 'en-LK')} · {tr(T.demo)}</Text>}
      {!payment && <Pressable accessibilityRole="button" onPress={() => { setAmount(''); setSelected(r.id); }} style={s.outline}><Ionicons name="flask-outline" color={C.primary} size={19}/><Text style={[s.label, { color: C.primary, textAlign: 'center', flexShrink: 1 }]}>{tr(T.record)}</Text></Pressable>}
      {payment?.status === 'pending' && <Pressable accessibilityRole="button" onPress={() => confirm(r.id)} style={s.primary}><Ionicons name="checkmark-circle-outline" color={C.onHeader} size={19}/><Text style={s.primaryText}>{tr(T.mark)}</Text></Pressable>}
    </View>)}
    <Modal visible={selected !== null} animationType="fade" presentationStyle="fullScreen" onRequestClose={close}>
      <SafeAreaView edges={['top','bottom','left','right']} style={s.screen}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.header}><Pressable accessibilityRole="button" accessibilityLabel={tr(T.close)} onPress={close} style={s.close}><Ionicons name="close-outline" color={C.text} size={25}/></Pressable><Text style={[s.heading, { flex: 1 }]}>{tr(T.record)}</Text></View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
            <View style={s.card}><Text style={s.body}>{tr(T.explain)}</Text><Text style={s.caption}>{selected}</Text><Text style={s.label}>{tr(T.amount)}</Text>
              <TextInput value={amount} onChangeText={setAmount} maxLength={7} keyboardType="number-pad" placeholder={tr(T.amountHint)} placeholderTextColor={C.textSecondary} style={s.input}/>
              <Pressable accessibilityRole="button" disabled={!validAmount} accessibilityState={{ disabled: !validAmount }} onPress={save} style={[s.primary, !validAmount && { opacity: 0.45 }]}><Text style={s.primaryText}>{tr(T.save)}</Text></Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  </View>;
}

const styles = (C: ReturnType<typeof useAppTheme>['colors'], _dark: boolean) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  hero: { borderRadius: 23, padding: 19, gap: 13 },
  heroTitle: { color: '#FFFFFF', fontSize: 23, fontWeight: '900', lineHeight: 31 },
  heroCaption: { color: '#DDEBD8', fontSize: 12, lineHeight: 18 },
  heroIcon: { width: 56, height: 56, borderRadius: 17, backgroundColor: '#FFFFFF18', justifyContent: 'center', alignItems: 'center' },
  heroAmount: { color: '#FFFFFF', fontSize: 33, fontWeight: '900', lineHeight: 41 },
  heroSmall: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  heroRow: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 14, backgroundColor: '#FFFFFF15' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 14, gap: 12 },
  label: { fontSize: 14, color: C.text, lineHeight: 21, fontWeight: '700' },
  heading: { fontSize: 18, color: C.text, lineHeight: 25, fontWeight: '800' },
  caption: { fontSize: 12, color: C.textSecondary, lineHeight: 18 },
  body: { fontSize: 14, color: C.text, lineHeight: 22 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, backgroundColor: C.surface, padding: 5, borderRadius: 15, borderWidth: 1, borderColor: C.border },
  filter: { flex: 1, minWidth: 65, minHeight: 44, padding: 6, borderRadius: 11, justifyContent: 'center' },
  empty: { alignItems: 'center', padding: 25, gap: 10 },
  icon: { width: 43, height: 43, alignItems: 'center', justifyContent: 'center', backgroundColor: C.primaryLight, borderRadius: 13 },
  status: { fontSize: 11, lineHeight: 17, fontWeight: '800', borderRadius: 9, padding: 7, maxWidth: '39%' },
  primary: { borderRadius: 13, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: C.header, padding: 11 },
  primaryText: { color: C.onHeader, textAlign: 'center', fontWeight: '800', flexShrink: 1, fontSize: 13, lineHeight: 20 },
  outline: { borderRadius: 13, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderColor: C.border, padding: 11 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border },
  close: { height: 44, width: 44, borderRadius: 13, backgroundColor: C.background, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 15, gap: 12 },
  input: { minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: C.border, color: C.text, backgroundColor: C.background, padding: 12, fontSize: 17 },
});