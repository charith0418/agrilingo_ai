import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import type { DemoRequest } from '@/services/volunteerWorkspaceDemo';
import { formatVisitDate, VISIT_SLOTS, type VisitCalendar, type SlotIssue, type VisitRecord, type VisitReportInput, type BookingSlot } from '@/services/volunteerVisitDemo';

type Copy = readonly [string, string, string];
type Icon = keyof typeof Ionicons.glyphMap;
type Filter = 'new' | 'accepted' | 'closed';
type Props = {
  requests: DemoRequest[];
  records: Record<string, VisitRecord>;
  mode: 'visits' | 'schedule' | 'history';
  calendar: VisitCalendar;
  selectedDate?: string;
  getIssue: (id: string) => SlotIssue | null;
  onDecision: (request: DemoRequest, decision: 'accepted' | 'declined') => void;
  onStart: (id: string) => boolean;
  onComplete: (id: string, input: VisitReportInput) => boolean;
};

const FIELD = require('../../assets/paddy-field.jpg');
const ART = require('../../assets/volunteer/volunteer-service-icons.png');
const T = {
  title: ['Field appointments', 'කුඹුරු හමුවීම්', 'வயல் சந்திப்புகள்'],
  subtitle: ['Manage visits and inspection reports', 'කුඹුරු හමු හා පරීක්ෂණ වාර්තා කළමනාකරණය', 'வயல் வருகைகளையும் ஆய்வு அறிக்கைகளையும் நிர்வகிக்கவும்'],
  demo: ['Practice appointments only', 'ආදර්ශ හමුවීම් පමණි', 'பயிற்சி சந்திப்புகள் மட்டும்'],
  new: ['Pending', 'පොරොත්තුවෙන්', 'நிலுவையில்'],
  accepted: ['Scheduled', 'සැලසුම් කළ', 'திட்டமிட்டவை'],
  closed: ['Previous', 'පෙර හමුවීම්', 'முந்தையவை'],
  completed: ['Completed', 'අවසන්', 'முடிந்தது'],
  declined: ['Declined', 'ප්‍රතික්ෂේප කළ', 'நிராகரிக்கப்பட்டது'],
  inspecting: ['Inspecting', 'පරීක්ෂා කරමින්', 'ஆய்வு நடைபெறுகிறது'],
  farmer: ['Sample farmer', 'ආදර්ශ ගොවියා', 'மாதிரி விவசாயி'],
  disease: ['Paddy disease', 'වී රෝග', 'நெல் நோய்'],
  nutrition: ['Crop nutrition', 'වගා පෝෂණය', 'பயிர் ஊட்டச்சத்து'],
  water: ['Water management', 'ජල කළමනාකරණය', 'நீர் மேலாண்மை'],
  pests: ['Pest concern', 'පළිබෝධ ගැටලුව', 'பூச்சிப் பிரச்சினை'],
  today: ['Sample: today', 'ආදර්ශය: අද', 'மாதிரி: இன்று'],
  tomorrow: ['Sample: tomorrow', 'ආදර්ශය: හෙට', 'மாதிரி: நாளை'],
  nextDay: ['Sample: day after tomorrow', 'ආදර්ශය: අනිද්දා', 'மாதிரி: நாளை மறுநாள்'],
  fee: ['Visit fee applies', 'පැමිණීමේ ගාස්තුව අදාළ වේ', 'வருகைக் கட்டணம் உண்டு'],
  details: ['View appointment', 'හමුවීම බලන්න', 'சந்திப்பைப் பார்க்கவும்'],
  report: ['View inspection report', 'පරීක්ෂණ වාර්තාව බලන්න', 'ஆய்வு அறிக்கையைப் பார்க்கவும்'],
  slotClosed: ['This time is blocked. Reopen it in My Schedule or decline the request.', 'මෙම වේලාව අවහිර කර ඇත. කාලසටහනෙන් විවෘත කරන්න හෝ ඉල්ලීම ප්‍රතික්ෂේප කරන්න.', 'இந்த நேரம் தடுக்கப்பட்டுள்ளது. அட்டவணையில் திறக்கவும் அல்லது கோரிக்கையை நிராகரிக்கவும்.'],
  slotBooked: ['This time is already booked. Choose another request or decline.', 'මෙම වේලාව දැනටමත් වෙන් කර ඇත. වෙනත් ඉල්ලීමක් තෝරන්න හෝ ප්‍රතික්ෂේප කරන්න.', 'இந்த நேரம் ஏற்கனவே முன்பதிவு செய்யப்பட்டுள்ளது. வேறு கோரிக்கையைத் தேர்ந்தெடுக்கவும் அல்லது நிராகரிக்கவும்.'],
  slotMissing: ['No valid appointment time is assigned.', 'වලංගු හමුවීමේ වේලාවක් නැත.', 'செல்லுபடியாகும் சந்திப்பு நேரம் இல்லை.'],
  accept: ['Accept appointment', 'හමුවීම භාරගන්න', 'சந்திப்பை ஏற்கவும்'],
  decline: ['Decline', 'ප්‍රතික්ෂේප කරන්න', 'நிராகரிக்கவும்'],
  noVisits: ['No sample appointments in this list', 'මෙම ලැයිස්තුවේ ආදර්ශ හමු නැත', 'இந்தப் பட்டியலில் மாதிரி சந்திப்புகள் இல்லை'],
  location: ['Field location', 'කුඹුරේ පිහිටීම', 'வயல் இருப்பிடம்'],
  samplePlace: ['Sample paddy area', 'ආදර්ශ වී වගා ප්‍රදේශය', 'மாதிரி நெல் வயல் பகுதி'],
  gps: ['Illustrative coordinates — not a real appointment', 'ආදර්ශ ඛණ්ඩාංක — සැබෑ හමුවීමක් නොවේ', 'விளக்க ஆயத்தொலைவுகள் — உண்மையான சந்திப்பு அல்ல'],
  gpsHelp: ['Live directions will be enabled when a farmer shares a verified field location. Do not travel to this sample point.', 'ගොවියා තහවුරු කළ ස්ථානය ලබා දුන් පසු සැබෑ මාර්ග පෙන්වයි. මෙම ආදර්ශ ස්ථානයට නොයන්න.', 'விவசாயி சரிபார்க்கப்பட்ட இருப்பிடத்தைப் பகிர்ந்த பின் வழிகாட்டல் கிடைக்கும். இந்த மாதிரி இடத்திற்குச் செல்ல வேண்டாம்.'],
  appointment: ['Appointment details', 'හමුවීමේ විස්තර', 'சந்திப்பு விவரங்கள்'],
  inspection: ['Field inspection', 'කුඹුරු පරීක්ෂණය', 'வயல் ஆய்வு'],
  start: ['Start practice inspection', 'ආදර්ශ පරීක්ෂණය අරඹන්න', 'பயிற்சி ஆய்வைத் தொடங்கவும்'],
  startNotice: ['This is a practice check-in, not a GPS-verified arrival.', 'මෙය ආදර්ශ පරීක්ෂණ ආරම්භයකි; GPS තහවුරු කිරීමක් නොවේ.', 'இது பயிற்சி தொடக்கம் மட்டுமே; GPS சரிபார்ப்பு அல்ல.'],
  observations: ['Field observations', 'කුඹුරේ නිරීක්ෂණ', 'வயல் அவதானிப்புகள்'],
  observationsHint: ['Describe the crop condition and what you observed.', 'වගාවේ තත්ත්වය හා දුටු දේ විස්තර කරන්න.', 'பயிரின் நிலை மற்றும் கண்டவற்றை விவரிக்கவும்.'],
  recommendations: ['Recommended next steps', 'ඊළඟට කළ යුතු දේ', 'பரிந்துரைக்கப்படும் அடுத்த படிகள்'],
  recommendationsHint: ['Record practical guidance for the farmer.', 'ගොවියාට අවශ්‍ය ප්‍රායෝගික උපදෙස් ලියන්න.', 'விவசாயிக்கான நடைமுறை ஆலோசனைகளைப் பதிவு செய்யவும்.'],
  photos: ['Inspection photos (optional)', 'පරීක්ෂණ ඡායාරූප (විකල්ප)', 'ஆய்வுப் படங்கள் (விருப்பம்)'],
  addPhoto: ['Add photo', 'ඡායාරූපයක් එක් කරන්න', 'படத்தைச் சேர்க்கவும்'],
  camera: ['Camera', 'කැමරාව', 'கேமரா'],
  gallery: ['Gallery', 'ඡායාරූප ගැලරිය', 'படத் தொகுப்பு'],
  permission: ['Camera permission required', 'කැමරා අවසරය අවශ්‍යයි', 'கேமரா அனுமதி தேவை'],
  remove: ['Remove photo', 'ඡායාරූපය ඉවත් කරන්න', 'படத்தை நீக்கவும்'],
  complete: ['Save report and finish', 'වාර්තාව සුරකිමින් අවසන් කරන්න', 'அறிக்கையைச் சேமித்து முடிக்கவும்'],
  confirm: ['Finish this practice visit?', 'මෙම ආදර්ශ හමුව අවසන් කරන්නද?', 'இந்தப் பயிற்சி வருகையை முடிக்கவா?'],
  confirmBody: ['The sample report will be available in History until you exit this workspace. Nothing is uploaded.', 'ආදර්ශ වාර්තාව මෙම කාර්ය පුවරුවෙන් පිටවන තුරු ඉතිහාසයේ පෙන්වයි. කිසිවක් උඩුගත නොවේ.', 'பணியிடத்திலிருந்து வெளியேறும் வரை மாதிரி அறிக்கை வரலாற்றில் இருக்கும். எதுவும் பதிவேற்றப்படாது.'],
  saved: ['Practice inspection report saved', 'ආදර්ශ පරීක්ෂණ වාර්තාව සුරකින ලදී', 'பயிற்சி ஆய்வு அறிக்கை சேமிக்கப்பட்டது'],
  noReport: ['No inspection report exists for this earlier sample.', 'මෙම පෙර ආදර්ශයට පරීක්ෂණ වාර්තාවක් නැත.', 'இந்த முந்தைய மாதிரிக்கு ஆய்வு அறிக்கை இல்லை.'],
  cancel: ['Cancel', 'අවලංගු කරන්න', 'ரத்துசெய்'],
  back: ['Back', 'ආපසු', 'பின்னால்'],
  discard: ['Discard unsaved report draft?', 'නොසුරැකූ වාර්තාව ඉවත් කරන්නද?', 'சேமிக்காத அறிக்கையை நீக்கவா?'],
  discardYes: ['Discard draft', 'කෙටුම්පත ඉවත් කරන්න', 'வரைவை நீக்கவும்'],
  error: ['Unable to complete this sample action.', 'මෙම ආදර්ශ ක්‍රියාව සම්පූර්ණ කළ නොහැක.', 'இந்த மாதிரி செயலை முடிக்க முடியவில்லை.'],
  required: ['Enter observations and recommendations to finish.', 'අවසන් කිරීමට නිරීක්ෂණ සහ උපදෙස් දෙකම ඇතුළත් කරන්න.', 'முடிக்க அவதானிப்புகளையும் பரிந்துரைகளையும் உள்ளிடவும்.'],
  started: ['Inspection started', 'පරීක්ෂණය ආරම්භ විය', 'ஆய்வு தொடங்கியது'],
  finished: ['Report saved', 'වාර්තාව සුරැකිණි', 'அறிக்கை சேமிக்கப்பட்டது'],
  payment: ['No payment is collected or verified in this preview.', 'මෙම ආදර්ශයේ ගෙවීම් අයකිරීමක් හෝ තහවුරු කිරීමක් නැත.', 'இந்த மாதிரியில் கட்டணம் வசூலிக்கவோ சரிபார்க்கவோ இல்லை.'],
} as const;

function Avatar() {
  return <View style={{ width: 46, height: 46, borderRadius: 16, overflow: 'hidden', backgroundColor: '#E3E8D7' }}>
    <Image accessible={false} source={ART} resizeMode="stretch" style={{ position: 'absolute', width: 138, height: 138, left: -46, top: -92 }}/>
  </View>;
}

export default function VolunteerFieldVisitManager({ requests, records, mode, calendar, selectedDate, getIssue, onDecision, onStart, onComplete }: Props) {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const tr = (v: Copy) => v[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C, dark), [C, dark]);
  const [filter, setFilter] = useState<Filter>(mode === 'schedule' ? 'accepted' : mode === 'history' ? 'closed' : 'new');
  const [selected, setSelected] = useState<string | null>(null);
  const visits = requests.filter(r => r.kind === 'visit' && (mode !== 'schedule' || !selectedDate || calendar.appointments[r.id]?.date === selectedDate));
  const group = (f: Filter) => visits.filter(r => f === 'closed' ? r.status === 'completed' || r.status === 'declined' : r.status === f);
  const active = visits.find(r => r.id === selected);
  const selectedFilter = mode === 'schedule' ? 'accepted' : mode === 'history' ? 'closed' : filter;
  return <View style={{ gap: 13 }}>
    {mode !== 'schedule' && <View style={s.hero}>
      <Image accessible={false} source={FIELD} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }}/>
      <LinearGradient colors={['#103D2BF2', '#103D2B99', '#103D2BEE']} style={s.heroInside}>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={s.heroTitle}>{tr(T.title)}</Text>
          <Text style={s.heroText}>{tr(T.subtitle)}</Text>
          <Text style={s.heroText}>{tr(T.demo)}</Text>
        </View>
        <Ionicons name="map-outline" size={40} color="#C8E7B4"/>
      </LinearGradient>
    </View>}
    {mode === 'visits' && <View style={s.filters}>
      {(['new', 'accepted', 'closed'] as Filter[]).map(f => <Pressable key={f} accessibilityRole="tab" accessibilityState={{ selected: f === selectedFilter }}
        onPress={() => setFilter(f)} style={[s.filter, f === selectedFilter && { backgroundColor: C.primaryLight }]}>
        <Text style={[s.count, { color: f === selectedFilter ? C.primary : C.text }]}>{group(f).length}</Text>
        <Text style={[s.caption, { textAlign: 'center', fontWeight: '700' }]}>{tr(T[f])}</Text>
      </Pressable>)}
    </View>}
    {group(selectedFilter).length === 0 && <View style={s.empty}><Ionicons name="calendar-clear-outline" size={37} color={C.textSecondary}/><Text style={s.body}>{tr(T.noVisits)}</Text></View>}
    {group(selectedFilter).map(r => {
      const record = records[r.id];
      const appointment = calendar.appointments[r.id];
      const status = r.status === 'accepted' && record ? T.inspecting : T[r.status];
      return <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={tr(T.details) + ': ' + tr(T.farmer) + ' ' + r.farmer}
        onPress={() => setSelected(r.id)} style={({ pressed }) => [s.card, pressed && { opacity: 0.72 }]}>
        <View style={s.row}><Avatar/><View style={{ flex: 1, gap: 3 }}>
          <Text style={s.label}>{tr(T.farmer)} {r.farmer}</Text>
          <Text style={s.caption}>{r.id}</Text>
        </View><Text style={s.status}>{tr(status)}</Text></View>
        <Text style={s.heading}>{tr(T[r.topic])}</Text>
        <View style={s.row}><Ionicons name="calendar-outline" color={C.primary} size={19}/><Text style={[s.body, { flex: 1 }]}>{appointment ? formatVisitDate(appointment.date, language, true) + ' · ' + VISIT_SLOTS[appointment.slot] : tr(T[r.slot])}</Text></View>
        <View style={s.row}><Ionicons name="location-outline" color={C.primary} size={19}/><Text style={[s.body, { flex: 1 }]}>{tr(T.samplePlace)}</Text></View>
        <View style={s.row}><Text style={s.paid}>{tr(T.fee)}</Text><View style={{ flex: 1 }}/><Ionicons name="chevron-forward" size={22} color={C.primary}/></View>
      </Pressable>;
    })}
    {active && <VisitDetails key={active.id} request={active} record={records[active.id]} appointment={calendar.appointments[active.id]} issue={getIssue(active.id)} onClose={() => setSelected(null)}
      onDecision={onDecision} onStart={onStart} onComplete={onComplete}/>}
  </View>;
}

function VisitDetails({ request, record, appointment, issue, onClose, onDecision, onStart, onComplete }: {
  request: DemoRequest; record?: VisitRecord; appointment?: BookingSlot; issue: SlotIssue | null; onClose: () => void;
  onDecision: Props['onDecision']; onStart: Props['onStart']; onComplete: Props['onComplete'];
}) {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const tr = (v: Copy) => v[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C, dark), [C, dark]);
  const [observations, setObservations] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const mounted = useRef(true);
  const pickerLock = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const editing = request.status === 'accepted' && !!record && !record.completedAt;
  function close() {
    if (pickerLock.current) return;
    if (editing && (observations.trim() || recommendations.trim() || photos.length)) {
      Alert.alert(tr(T.discard), undefined, [{ text: tr(T.cancel), style: 'cancel' }, { text: tr(T.discardYes), style: 'destructive', onPress: onClose }]);
      return;
    }
    onClose();
  }
  async function pick(camera: boolean) {
    if (!editing || pickerLock.current || photos.length >= 3) return;
    pickerLock.current = true; setPicking(true);
    try {
      if (camera && Platform.OS !== 'web') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) { if (mounted.current) Alert.alert(tr(T.permission)); return; }
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.75 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75, allowsMultipleSelection: true, selectionLimit: 3 - photos.length });
      if (!result.canceled && mounted.current) setPhotos(current => [...new Set([...current, ...result.assets.map(a => a.uri)])].slice(0, 3));
    } catch { if (mounted.current) Alert.alert(tr(T.error)); }
    finally { pickerLock.current = false; if (mounted.current) setPicking(false); }
  }
  function save() {
    if (!editing || pickerLock.current) return;
    if (!observations.trim() || !recommendations.trim()) { Alert.alert(tr(T.required)); return; }
    Alert.alert(tr(T.confirm), tr(T.confirmBody), [
      { text: tr(T.cancel), style: 'cancel' },
      { text: tr(T.complete), onPress: () => {
        if (onComplete(request.id, { observations, recommendations, photos })) {
          setObservations(''); setRecommendations(''); setPhotos([]);
          Alert.alert(tr(T.saved));
        }
      } },
    ]);
  }
  function button(label: Copy, icon: Icon, press: () => void, outline = false, disabled = false) {
    return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={press}
      style={[s.button, outline && s.outline, disabled && { opacity: 0.45 }]}>
      <Ionicons name={icon} size={20} color={outline ? C.primary : C.onHeader}/>
      <Text style={[s.buttonText, outline && { color: C.primary }]}>{tr(label)}</Text>
    </Pressable>;
  }
  const shownPhotos = request.status === 'completed' ? record?.report?.photos ?? [] : photos;
  return <Modal visible animationType="fade" presentationStyle="fullScreen" onRequestClose={close}>
    <SafeAreaView edges={['top','bottom','left','right']} style={s.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr(T.back)} onPress={close} style={s.iconButton}><Ionicons name="arrow-back" size={24} color={C.text}/></Pressable>
          <Text style={[s.heading, { flex: 1 }]}>{tr(request.status === 'completed' ? T.report : T.appointment)}</Text>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
          <View style={s.card}>
            <View style={s.row}><Avatar/><View style={{ flex: 1, gap: 3 }}><Text style={s.heading}>{tr(T.farmer)} {request.farmer}</Text><Text style={s.caption}>{request.id}</Text></View></View>
            <Text style={s.label}>{tr(T[request.topic])}</Text>
            <View style={s.row}><Ionicons name="calendar-outline" size={20} color={C.primary}/><Text style={s.body}>{appointment ? formatVisitDate(appointment.date, language) + ' · ' + VISIT_SLOTS[appointment.slot] : tr(T[request.slot])}</Text></View>
            <Text style={s.paid}>{tr(T.fee)}</Text><Text style={s.caption}>{tr(T.payment)}</Text>
          </View>
          <View style={s.card}>
            <Text style={s.heading}>{tr(T.location)}</Text>
            <View style={s.fieldPreview}><Image accessible={false} source={FIELD} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover"/><View style={s.fieldShade}><Ionicons name="location" size={34} color="#FFFFFF"/><Text style={s.fieldLabel}>{tr(T.samplePlace)}</Text></View></View>
            <Text style={s.label}>7.20° N, 80.60° E</Text>
            <Text style={s.caption}>{tr(T.gps)}</Text>
            <Text style={s.body}>{tr(T.gpsHelp)}</Text>
          </View>
          {request.status === 'new' && <View style={s.card}>
            {issue && <Text style={s.caption}>{tr(issue === 'closed' ? T.slotClosed : issue === 'booked' ? T.slotBooked : T.slotMissing)}</Text>}
            {button(T.accept, 'checkmark-circle-outline', () => onDecision(request, 'accepted'), false, !!issue)}
            {button(T.decline, 'close-circle-outline', () => onDecision(request, 'declined'), true)}
          </View>}
          {request.status === 'declined' && <View style={s.card}><Text style={s.label}>{tr(T.declined)}</Text></View>}
          {request.status === 'accepted' && !record && <View style={s.card}>
            <Text style={s.heading}>{tr(T.inspection)}</Text><Text style={s.body}>{tr(T.startNotice)}</Text>
            {button(T.start, 'walk-outline', () => onStart(request.id))}
          </View>}
          {editing && <View style={s.card}>
            <Text style={s.heading}>{tr(T.inspection)}</Text><View style={s.row}><Ionicons name="checkmark-circle" size={20} color={C.primary}/><Text style={[s.body, { flex: 1 }]}>{tr(T.started)}</Text></View>
            <Text style={s.label}>{tr(T.observations)}</Text>
            <TextInput multiline maxLength={1500} value={observations} onChangeText={setObservations} placeholder={tr(T.observationsHint)} placeholderTextColor={C.textSecondary} style={s.input}/>
            <Text style={s.label}>{tr(T.recommendations)}</Text>
            <TextInput multiline maxLength={1500} value={recommendations} onChangeText={setRecommendations} placeholder={tr(T.recommendationsHint)} placeholderTextColor={C.textSecondary} style={s.input}/>
            <Text style={s.label}>{tr(T.photos)} · {photos.length}/3</Text>
            <View style={s.row}>
              <View style={{ flex: 1 }}>{button(T.camera, 'camera-outline', () => void pick(true), true, picking || photos.length >= 3)}</View>
              <View style={{ flex: 1 }}>{button(T.gallery, 'images-outline', () => void pick(false), true, picking || photos.length >= 3)}</View>
            </View>
            {shownPhotos.length > 0 && <View style={s.photos}>{shownPhotos.map(uri => <View key={uri} style={s.photoBox}><Image source={{ uri }} style={s.photo}/><Pressable accessibilityRole="button" accessibilityLabel={tr(T.remove)} onPress={() => setPhotos(p => p.filter(item => item !== uri))} style={s.remove}><Ionicons name="close-circle" size={24} color="#FFFFFF"/></Pressable></View>)}</View>}
            {!observations.trim() || !recommendations.trim() ? <Text style={s.caption}>{tr(T.required)}</Text> : null}
            {button(T.complete, 'checkmark-done-outline', save, false, picking || !observations.trim() || !recommendations.trim())}
          </View>}
          {request.status === 'completed' && <View style={s.card}>
            <View style={s.row}><Ionicons name="checkmark-circle" size={24} color={C.primary}/><Text style={[s.heading, { flex: 1 }]}>{tr(T.completed)}</Text></View>
            {record?.report ? <>
              <Text style={s.caption}>{tr(T.finished)} · {record.completedAt ? new Date(record.completedAt).toLocaleString() : ''}</Text>
              <Text style={s.label}>{tr(T.observations)}</Text><Text style={s.body}>{record.report.observations}</Text>
              <Text style={s.label}>{tr(T.recommendations)}</Text><Text style={s.body}>{record.report.recommendations}</Text>
              {shownPhotos.length > 0 && <><Text style={s.label}>{tr(T.photos)}</Text><View style={s.photos}>{shownPhotos.map(uri => <View key={uri} style={s.photoBox}><Image source={{ uri }} style={s.photo}/></View>)}</View></>}
            </> : <Text style={s.body}>{tr(T.noReport)}</Text>}
          </View>}
          <Text style={s.caption}>{tr(T.demo)}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}

const styles = (C: ReturnType<typeof useAppTheme>['colors'], dark: boolean) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  header: { flexDirection: 'row', gap: 9, alignItems: 'center', padding: 12, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border },
  iconButton: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: C.background },
  content: { padding: 15, paddingBottom: 25, gap: 13 },
  hero: { borderRadius: 23, overflow: 'hidden', backgroundColor: '#103D2B' },
  heroInside: { padding: 19, minHeight: 126, flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroTitle: { color: '#FFFFFF', fontSize: 24, lineHeight: 32, fontWeight: '900' },
  heroText: { color: '#E0EFDF', fontSize: 12, lineHeight: 18 },
  filters: { flexDirection: 'row', padding: 4, gap: 4, backgroundColor: C.surface, borderRadius: 17, borderWidth: 1, borderColor: C.border },
  filter: { flex: 1, padding: 8, alignItems: 'center', borderRadius: 12, gap: 3 },
  count: { fontSize: 23, fontWeight: '900' },
  card: { backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 20, padding: 15, gap: 12 },
  label: { color: C.text, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  heading: { color: C.text, fontSize: 18, lineHeight: 25, fontWeight: '800' },
  body: { color: C.textSecondary, fontSize: 14, lineHeight: 22 },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  status: { backgroundColor: C.primaryLight, color: C.primary, fontSize: 11, fontWeight: '800', borderRadius: 9, padding: 7, maxWidth: '40%' },
  paid: { alignSelf: 'flex-start', backgroundColor: dark ? '#492A25' : '#FCE6E0', color: dark ? '#FFB9AE' : '#A6382D', fontSize: 12, lineHeight: 18, fontWeight: '800', borderRadius: 9, padding: 8, flexShrink: 1 },
  empty: { padding: 27, alignItems: 'center', gap: 10 },
  fieldPreview: { height: 125, borderRadius: 14, overflow: 'hidden', backgroundColor: '#305A39' },
  fieldShade: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(12,46,30,0.43)', gap: 5 },
  fieldLabel: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  button: { minHeight: 48, borderRadius: 13, backgroundColor: C.header, padding: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  outline: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  buttonText: { color: C.onHeader, flexShrink: 1, textAlign: 'center', fontSize: 13, lineHeight: 19, fontWeight: '800' },
  input: { minHeight: 105, borderRadius: 13, borderWidth: 1, borderColor: C.border, padding: 12, color: C.text, backgroundColor: C.background, fontSize: 15, lineHeight: 22, textAlignVertical: 'top' },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photoBox: { width: '30%', aspectRatio: 1, borderRadius: 10, overflow: 'hidden', backgroundColor: C.background },
  photo: { width: '100%', height: '100%' },
  remove: { position: 'absolute', right: 2, top: 2, backgroundColor: '#17241D99', borderRadius: 15, padding: 3 },
});