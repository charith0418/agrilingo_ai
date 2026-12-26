import Ionicons from '@expo/vector-icons/Ionicons';
import * as FileSystem from 'expo-file-system/legacy';
import VolunteerConsultationInbox, { type ConsultationMessages, type LocalMessage } from '@/components/consultation/VolunteerConsultationInbox';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Animated, Easing, Image, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { appConfig } from '@/constants/config';
import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import { useSession } from '@/context/SessionContext';
import type { DemoRequest } from '@/services/volunteerWorkspaceDemo';
import VolunteerEarningsScreen from '@/components/consultation/VolunteerEarningsScreen';
import VolunteerProfilePanel from '@/components/consultation/VolunteerProfilePanel';
import { emptyDemoProfile, addSamplePayment, receiveSamplePayment, type DemoPayment, type ProfileDraft } from '@/services/volunteerAccountDemo';
import VolunteerFeedbackScreen from '@/components/consultation/VolunteerFeedbackScreen';
import { addDemoFeedback, createDemoFeedback, feedbackSummary, type StarValue } from '@/services/volunteerFeedbackDemo';
import VolunteerScheduleCalendar from '@/components/consultation/VolunteerScheduleCalendar';
import VolunteerFieldVisitManager from '@/components/consultation/VolunteerFieldVisitManager';
import { createVisitWorkspace, decideWorkspaceRequest, startDemoVisit, finishDemoVisit, toggleVisitSlot, appointmentIssue, type VisitSlot, type VisitReportInput } from '@/services/volunteerVisitDemo';

type Copy = readonly [string, string, string];
type Icon = keyof typeof Ionicons.glyphMap;
type Tab = 'home' | 'inbox' | 'visits' | 'profile' | 'schedule' | 'history' | 'ratings' | 'earnings';

const FIELD = require('../assets/paddy-field.jpg');
// Dedicated 3 x 3 volunteer icon atlas, separate from the farmer assets.
const ART = require('../assets/volunteer/volunteer-service-icons.png');

const T = {
  menu: ['Open navigation menu', 'මෙනුව විවෘත කරන්න', 'வழிசெலுத்தல் பட்டியலைத் திறக்கவும்'],
  closeMenu: ['Close menu', 'මෙනුව වසන්න', 'பட்டியலை மூடவும்'],
  preferences: ['Preferences', 'සැකසුම්', 'விருப்பங்கள்'],
  language: ['Language', 'භාෂාව', 'மொழி'],
  darkMode: ['Dark theme', 'අඳුරු තේමාව', 'இருண்ட தீம்'],
  title: ['Volunteer workspace', 'ස්වේච්ඡා උපදේශක කාර්ය පුවරුව', 'தன்னார்வலர் பணியிடம்'],
  overview: ['Your overview', 'ඔබේ සාරාංශය', 'உங்கள் கண்ணோட்டம்'],
  showingDemo: ['Demo workspace · sample requests only', 'ආදර්ශ කාර්ය පුවරුව · ආදර්ශ ඉල්ලීම් පමණි', 'மாதிரி பணியிடம் · மாதிரி கோரிக்கைகள் மட்டும்'],
  profileSettings: ['Account', 'ගිණුම', 'கணக்கு'],
  welcome: ['Welcome, Volunteer', 'ආයුබෝවන්, උපදේශකතුමනි', 'வரவேற்கிறோம், தன்னார்வலரே'],
  help: ['Help farmers grow healthier crops.', 'ගොවීන්ට සෞඛ්‍ය සම්පන්න වගාවක් ලබාගැනීමට සහාය වන්න.', 'ஆரோக்கியமான பயிர்களை வளர்க்க விவசாயிகளுக்கு உதவுங்கள்.'],
  demo: ['Development preview — sample requests only', 'සංවර්ධන ආදර්ශය — ආදර්ශ ඉල්ලීම් පමණි', 'மேம்பாட்டு மாதிரி — மாதிரி கோரிக்கைகள் மட்டும்'],
  demoBody: ['Practice messages and requests stay on this device during the preview. No real farmer records, bookings or payments are connected. Changes reset on exit.', 'සැබෑ ගොවි වාර්තා, පණිවිඩ, වෙන්කිරීම් හෝ ගෙවීම් සම්බන්ධ නැත. පිටවීමේදී වෙනස්කම් ඉවත් වේ.', 'உண்மையான விவசாயி பதிவுகள், செய்திகள், முன்பதிவுகள் அல்லது பணம் இணைக்கப்படவில்லை. வெளியேறும்போது மாற்றங்கள் மீட்டமைக்கப்படும்.'],
  locked: ['Volunteer preview unavailable', 'ස්වේච්ඡා ආදර්ශය ලබාගත නොහැක', 'தன்னார்வலர் மாதிரி கிடைக்கவில்லை'],
  online: ['Available for sample chats', 'ආදර්ශ කතාබස් සඳහා සූදානම්', 'மாதிரி உரையாடலுக்கு தயார்'],
  offline: ['Unavailable for sample chats', 'ආදර්ශ කතාබස් සඳහා සූදානම් නැත', 'மாதிரி உரையாடலுக்கு கிடைக்கவில்லை'],
  onlineHelp: ['Try accepting an incoming sample chat.', 'ලැබෙන ආදර්ශ කතාබසක් භාරගෙන බලන්න.', 'வரும் மாதிரி உரையாடலை ஏற்க முயலவும்.'],
  offlineHelp: ['Turn on availability before accepting a new sample chat.', 'නව ආදර්ශ කතාබසක් භාරගැනීමට පෙර සූදානම් තත්ත්වය සක්‍රිය කරන්න.', 'புதிய மாதிரி உரையாடலை ஏற்கும் முன் கிடைப்பதை இயக்கவும்.'],
  home: ['Home', 'මුල් පිටුව', 'முகப்பு'],
  inbox: ['Messages', 'පණිවිඩ', 'செய்திகள்'],
  visits: ['Field visits', 'කුඹුරු හමු', 'வயல் பார்வைகள்'],
  profile: ['Profile', 'පැතිකඩ', 'சுயவிவரம்'],
  schedule: ['My schedule', 'මගේ කාලසටහන', 'எனது அட்டவணை'],
  history: ['History', 'ඉතිහාසය', 'வரலாறு'],
  ratings: ['Ratings', 'ඇගයීම්', 'மதிப்பீடுகள்'],
  earnings: ['Earnings', 'ආදායම්', 'வருமானம்'],
  services: ['Manage services', 'සේවා කළමනාකරණය', 'சேவை மேலாண்மை'],
  newChats: ['New chats', 'නව කතාබස්', 'புதிய உரையாடல்கள்'],
  newVisits: ['Visit requests', 'හමුවීම් ඉල්ලීම්', 'வருகை கோரிக்கைகள்'],
  upcoming: ['Scheduled visits', 'සැලසුම් කළ හමුවීම්', 'திட்டமிட்ட வருகைகள்'],
  recent: ['Recent sample requests', 'මෑත ආදර්ශ ඉල්ලීම්', 'சமீபத்திய மாதிரி கோரிக்கைகள்'],
  all: ['All', 'සියල්ල', 'அனைத்தும்'],
  new: ['New', 'නව', 'புதிய'],
  accepted: ['Accepted', 'භාරගෙන ඇත', 'ஏற்கப்பட்டது'],
  declined: ['Declined', 'ප්‍රතික්ෂේප කළා', 'நிராகரிக்கப்பட்டது'],
  completed: ['Completed', 'සම්පූර්ණයි', 'முடிந்தது'],
  accept: ['Accept sample', 'ආදර්ශය භාරගන්න', 'மாதிரியை ஏற்கவும்'],
  decline: ['Decline', 'ප්‍රතික්ෂේප කරන්න', 'நிராகரிக்கவும்'],
  complete: ['Mark sample complete', 'ආදර්ශය සම්පූර්ණ කරන්න', 'மாதிரியை முடிக்கவும்'],
  confirm: ['Confirm sample decision', 'ආදර්ශ තීරණය තහවුරු කරන්න', 'மாதிரி முடிவை உறுதிசெய்க'],
  confirmBody: ['Only the fictional request on this screen will change.', 'මෙම තිරයේ කල්පිත ඉල්ලීම පමණක් වෙනස් වේ.', 'இந்தத் திரையின் கற்பனை கோரிக்கை மட்டும் மாறும்.'],
  cancel: ['Cancel', 'අවලංගු කරන්න', 'ரத்துசெய்'],
  empty: ['No sample requests here.', 'මෙහි ආදර්ශ ඉල්ලීම් නැත.', 'இங்கு மாதிரி கோரிக்கைகள் இல்லை.'],
  farmer: ['Sample farmer', 'ආදර්ශ ගොවියා', 'மாதிரி விவசாயி'],
  disease: ['Paddy disease concern', 'වී රෝග ගැටලුව', 'நெல் நோய் பிரச்சினை'],
  nutrition: ['Fertilizer question', 'පොහොර ප්‍රශ්නය', 'உரக் கேள்வி'],
  water: ['Irrigation question', 'වාරිමාර්ග ප්‍රශ්නය', 'நீர்ப்பாசனக் கேள்வி'],
  pests: ['Pest concern', 'පළිබෝධ ගැටලුව', 'பூச்சி பிரச்சினை'],
  today: ['Sample: today', 'ආදර්ශය: අද', 'மாதிரி: இன்று'],
  tomorrow: ['Sample: tomorrow', 'ආදර්ශය: හෙට', 'மாதிரி: நாளை'],
  nextDay: ['Sample: day after tomorrow', 'ආදර්ශය: අනිද්දා', 'மாதிரி: நாளை மறுநாள்'],
  chat: ['Online consultation', 'මාර්ගගත උපදේශනය', 'இணைய ஆலோசனை'],
  visit: ['Field visit', 'කුඹුරු හමුව', 'வயல் பார்வை'],
  remoteFree: ['Free consultation', 'නොමිලේ උපදේශනය', 'இலவச ஆலோசனை'],
  visitFee: ['Visit fee applies', 'පැමිණීමේ ගාස්තුව අදාළ වේ', 'வருகைக் கட்டணம் உண்டு'],
  visitUnavailable: ['Actual field directions require a real confirmed appointment.', 'සැබෑ කුඹුරු ගමන් මාර්ග සඳහා තහවුරු කළ හමුවක් අවශ්‍යයි.', 'உண்மையான வயல் வழிகாட்டலுக்கு உறுதிசெய்யப்பட்ட சந்திப்பு தேவை.'],
  demoProfile: ['Demo volunteer', 'ආදර්ශ උපදේශකයා', 'மாதிரி தன்னார்வலர்'],
  sampleRole: ['Sample workspace only — not a verified volunteer', 'ආදර්ශ කාර්ය පුවරුව පමණි — තහවුරු කළ උපදේශකයෙකු නොවේ', 'மாதிரி பணியிடம் மட்டும் — சரிபார்க்கப்பட்ட தன்னார்வலர் அல்ல'],
  specialty: ['Sample specializations', 'ආදර්ශ විශේෂ ක්ෂේත්‍ර', 'மாதிரி சிறப்புத் துறைகள்'],
  ratingHelp: ['Real ratings will appear after completed consultations and verified feedback.', 'සැබෑ ඇගයීම් සම්පූර්ණ හමු හා තහවුරු කළ ප්‍රතිචාර ලැබුණු පසු පෙන්වයි.', 'முடிந்த ஆலோசனைகளும் சரிபார்க்கப்பட்ட பின்னூட்டமும் கிடைத்த பின் உண்மையான மதிப்பீடுகள் தோன்றும்.'],
  earningsHelp: ['No earnings or payment records are connected. Online guidance is free; field visit fees will be handled separately.', 'ආදායම් හෝ ගෙවීම් වාර්තා සම්බන්ධ නැත. මාර්ගගත උපදේශනය නොමිලේ; කුඹුරු හමුවීම් ගාස්තු වෙනම සකස් වේ.', 'வருமானம் அல்லது பணப் பதிவுகள் இணைக்கப்படவில்லை. இணைய ஆலோசனை இலவசம்; வயல் பார்வைக் கட்டணம் தனியாகக் கையாளப்படும்.'],
  notAvailable: ['Not available yet', 'තවම ලබාගත නොහැක', 'இன்னும் கிடைக்கவில்லை'],
  exit: ['Exit volunteer preview', 'ස්වේච්ඡා ආදර්ශයෙන් පිටවන්න', 'தன்னார்வலர் மாதிரியிலிருந்து வெளியேறவும்'],
  exitBody: ['Sample changes will be discarded. Return to the volunteer entry screen?', 'ආදර්ශ වෙනස්කම් ඉවත් වේ. පිවිසුම් තිරයට ආපසු යන්නද?', 'மாதிரி மாற்றங்கள் நீக்கப்படும். நுழைவுத் திரைக்குத் திரும்பவா?'],
  back: ['Back to home', 'මුල් පිටුවට', 'முகப்புக்குத் திரும்பவும்'],
  error: ['Unable to change the sample request.', 'ආදර්ශ ඉල්ලීම වෙනස් කළ නොහැක.', 'மாதிரி கோரிக்கையை மாற்ற முடியவில்லை.'],
} as const;

const SHORTCUTS: { tab: Tab; art: number }[] = [
  { tab: 'inbox', art: 0 },
  { tab: 'visits', art: 1 },
  { tab: 'schedule', art: 2 },
  { tab: 'history', art: 3 },
  { tab: 'ratings', art: 4 },
  { tab: 'earnings', art: 5 },
];

const MENU_LINKS: { tab: Tab; icon: Icon }[] = [
  { tab: 'home', icon: 'home-outline' },
  { tab: 'inbox', icon: 'chatbubbles-outline' },
  { tab: 'visits', icon: 'map-outline' },
  { tab: 'schedule', icon: 'calendar-outline' },
  { tab: 'history', icon: 'time-outline' },
  { tab: 'ratings', icon: 'star-outline' },
  { tab: 'earnings', icon: 'wallet-outline' },
  { tab: 'profile', icon: 'person-circle-outline' },
];

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
] as const;

const TABS: { tab: Tab; icon: Icon }[] = [
  { tab: 'home', icon: 'home-outline' }, { tab: 'inbox', icon: 'chatbubbles-outline' },
  { tab: 'visits', icon: 'calendar-outline' }, { tab: 'profile', icon: 'person-outline' },
];

function Art({ index, size = 58 }: { index: number; size?: number }) {
  return <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, overflow: 'hidden', borderRadius: size * 0.26, backgroundColor: '#E3E8D7' }}>
    <Image accessible={false} source={ART} resizeMode="stretch"
      style={{ position: 'absolute', width: size * 3, height: size * 3, left: -(index % 3) * size, top: -Math.floor(index / 3) * size }} />
  </View>;
}

export default function VolunteerWorkspaceScreen({ onExit }: { onExit: () => void }) {
  const { colors: C, dark, toggleTheme } = useAppTheme();
  const { language, setLanguage } = useTranslation();
  const { status } = useSession();
  const tr = (copy: Copy) => copy[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C, dark), [C, dark]);
  const { width } = useWindowDimensions();
  const iconSize = width < 355 ? 58 : 76;
  const heroMotion = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const enabled = __DEV__ && appConfig.useMockApi && status === 'signedOut';
  const [available, setAvailable] = useState(false);
  const [workspace, setWorkspace] = useState(createVisitWorkspace);
  const { requests } = workspace;
  const [volunteerProfile, setVolunteerProfile] = useState(emptyDemoProfile);
  const [payments, setPayments] = useState<DemoPayment[]>([]);
  const [feedback, setFeedback] = useState(() => createDemoFeedback(requests));
  const ratingOverview = feedbackSummary(feedback);
  const [selectedDate, setSelectedDate] = useState(() => workspace.calendar.baseDate);
  const [messages, setMessages] = useState<ConsultationMessages>({});
  const voiceFiles = useRef(new Set<string>());
  useEffect(() => () => {
    for (const uri of voiceFiles.current) {
      if (uri.startsWith('file:')) void FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => undefined);
    }
    voiceFiles.current.clear();
  }, []);
  function addMessage(id: string, message: LocalMessage) {
    if (!enabled || !requests.some(r => r.id === id && r.kind === 'chat' && r.status === 'accepted')) return;
    setMessages(current => ({ ...current, [id]: [...(current[id] ?? []), message] }));
  }
  const [tab, setTab] = useState<Tab>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const activeBottom = tab === 'schedule' || tab === 'history' ? 'visits' : tab === 'ratings' || tab === 'earnings' ? 'profile' : tab;
  const newChats = requests.filter(r => r.kind === 'chat' && r.status === 'new').length;
  const newVisits = requests.filter(r => r.kind === 'visit' && r.status === 'new').length;
  const upcoming = requests.filter(r => r.kind === 'visit' && r.status === 'accepted').length;
  const paidInk = dark ? '#FFB9AE' : '#A6382D';
  const paidBg = dark ? '#492A25' : '#FCE6E0';
  const newRequests = requests.filter(r => r.status === 'new');
  const recent = [
    newRequests.find(r => r.kind === 'chat'),
    newRequests.find(r => r.kind === 'visit'),
  ].filter((r): r is DemoRequest => Boolean(r));

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (active) setReduceMotion(value);
    }).catch(() => { if (active) setReduceMotion(true); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { active = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    if (tab !== 'home' || reduceMotion !== false) {
      heroMotion.setValue(1);
      return;
    }
    heroMotion.setValue(0);
    const animation = Animated.timing(heroMotion, {
      toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [tab, reduceMotion, heroMotion]);

  function go(next: Tab) { setMenuOpen(false); setTab(next); }

  function exit() {
    Alert.alert(tr(T.exit), tr(T.exitBody), [
      { text: tr(T.cancel), style: 'cancel' },
      { text: tr(T.exit), style: 'destructive', onPress: () => { setMenuOpen(false); onExit(); } },
    ]);
  }

  function action(label: Copy, icon: Icon, press: () => void, outline = false, disabled = false) {
    return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={press}
      style={({ pressed }) => [s.action, outline && s.outline, (disabled || pressed) && { opacity: 0.5 }]}>
      <Ionicons name={icon} size={20} color={outline ? C.primary : C.onHeader}/>
      <Text style={[s.actionText, outline && { color: C.primary }]}>{tr(label)}</Text>
    </Pressable>;
  }

  function decide(request: DemoRequest, next: 'accepted' | 'declined' | 'completed') {
    if (!enabled || (next === 'accepted' && request.kind === 'chat' && !available)) return;
    Alert.alert(tr(T.confirm), tr(T.confirmBody), [
      { text: tr(T.cancel), style: 'cancel' },
      { text: tr(next === 'accepted' ? T.accept : next === 'declined' ? T.decline : T.complete),
        onPress: () => {
          try { setWorkspace(decideWorkspaceRequest(workspace, request.id, next, available)); }
          catch { Alert.alert(tr(T.error)); }
        } },
    ]);
  }

  function recordSamplePayment(id: string, amount: number) {
    if (!enabled) return false;
    try { setPayments(addSamplePayment(requests, payments, id, amount)); return true; }
    catch { return false; }
  }
  function receivePayment(id: string) {
    if (!enabled) return false;
    try { setPayments(receiveSamplePayment(requests, payments, id)); return true; }
    catch { return false; }
  }
  function saveSampleProfile(value: ProfileDraft) {
    if (!enabled) return;
    setVolunteerProfile(value);
  }

  function simulateFeedback(id: string, stars: StarValue, comment: string) {
    if (!enabled) return false;
    try {
      setFeedback(addDemoFeedback(requests, feedback, id, stars, comment));
      return true;
    } catch {
      return false;
    }
  }

  function toggleSlot(date: string, slot: VisitSlot) {
    if (!enabled) return;
    try { setWorkspace(toggleVisitSlot(workspace, date, slot)); }
    catch { Alert.alert(tr(T.error)); }
  }

  function startVisit(id: string) {
    if (!enabled) return false;
    try {
      setWorkspace(startDemoVisit(workspace, id));
      return true;
    } catch {
      Alert.alert(tr(T.error));
      return false;
    }
  }

  function completeVisit(id: string, input: VisitReportInput) {
    if (!enabled) return false;
    try {
      setWorkspace(finishDemoVisit(workspace, id, input));
      return true;
    } catch {
      Alert.alert(tr(T.error));
      return false;
    }
  }

  function stat(label: Copy, count: number, next: Tab, icon: Icon) {
    return <Pressable accessibilityRole="button" accessibilityLabel={tr(label) + ': ' + count} onPress={() => go(next)}
      style={({ pressed }) => [s.stat, pressed && s.pressed]}>
      <View style={s.statIcon}><Ionicons name={icon} size={19} color={C.primary}/></View>
      <Text style={s.statNumber}>{count}</Text>
      <Text style={s.statLabel}>{tr(label)}</Text>
    </Pressable>;
  }

  function requestCard(request: DemoRequest) {
    const chat = request.kind === 'chat';
    return <View key={request.id} style={s.card}>
      <View style={s.requestHeader}>
        <Art index={7} size={48}/>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={s.heading}>{tr(T.farmer)} {request.farmer}</Text>
          <Text style={s.caption}>{request.id}</Text>
        </View>
        <View style={[s.pill, { backgroundColor: C.primaryLight }]}><Text style={[s.pillText, { color: C.primary }]}>{tr(T[request.status])}</Text></View>
      </View>
      <Text style={s.label}>{tr(T[request.topic])}</Text>
      <View style={s.meta}>
        <Ionicons name={chat ? 'chatbubbles-outline' : 'calendar-outline'} size={18} color={C.textSecondary}/>
        <Text style={[s.caption, { flex: 1 }]}>{tr(T[request.kind])} · {tr(T[request.slot])}</Text>
      </View>
      <View style={[s.pill, { backgroundColor: chat ? C.primaryLight : paidBg }]}><Text style={[s.pillText, { color: chat ? C.primary : paidInk }]}>{tr(chat ? T.remoteFree : T.visitFee)}</Text></View>
      {request.status === 'new' && <>
        {chat && !available && <Text style={s.caption}>{tr(T.offlineHelp)}</Text>}
        <View style={s.row}>
          <View style={{ flex: 1 }}>{action(T.accept, 'checkmark', () => decide(request, 'accepted'), false, chat && !available)}</View>
          <View style={{ flex: 1 }}>{action(T.decline, 'close', () => decide(request, 'declined'), true)}</View>
        </View>
      </>}
      {request.status === 'accepted' && <>
        <Text style={s.caption}>{tr(T.visitUnavailable)}</Text>
        {action(T.complete, 'checkmark-done-outline', () => decide(request, 'completed'), true)}
      </>}
    </View>;
  }

  function list(items: DemoRequest[]) {
    return items.length ? items.map(r => requestCard(r)) : <View style={s.card}><Text style={s.body}>{tr(T.empty)}</Text></View>;
  }

  if (!enabled) return <View style={s.locked}><Ionicons name="lock-closed-outline" size={40} color={C.primary}/><Text style={s.heroTitleDark}>{tr(T.locked)}</Text>{action(T.exit, 'arrow-back', onExit, true)}</View>;

  return (
    <View style={s.screen}>
      <View style={s.header}>
        {tab === 'home' ? (
          <>
            <Pressable accessibilityRole="button" accessibilityLabel={tr(T.menu)}
              onPress={() => setMenuOpen(true)} style={({ pressed }) => [s.brandMark, pressed && s.pressed]}>
              <Ionicons name="menu-outline" size={27} color="#FFFFFF" />
            </Pressable>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.brandText}>Govi Saviya <Text style={s.brandAI}>AI</Text></Text>
              <Text style={s.headerSubtitle}>{tr(T.title)}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={tr(T.profile)} onPress={() => go('profile')}
              style={({ pressed }) => [s.headerAvatar, pressed && s.pressed]}>
              <Art index={6} size={42}/>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable accessibilityRole="button" accessibilityLabel={tr(T.back)} onPress={() => go('home')} style={s.headerIcon}>
              <Ionicons name="arrow-back" size={24} color={C.text}/>
            </Pressable>
            <Text style={[s.headerTitle, { flex: 1 }]}>{tr(T[tab])}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={tr(T.menu)}
              onPress={() => setMenuOpen(true)} style={s.headerIcon}>
              <Ionicons name="menu-outline" size={25} color={C.text}/>
            </Pressable>
          </>
        )}
      </View>
      <ScrollView key={tab} style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
        {tab === 'home' ? (
          <>
            <Animated.View style={{ opacity: heroMotion, transform: [{ translateY: heroMotion.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
              <View style={s.hero}>
                <Image accessible={false} source={FIELD} resizeMode="cover" style={s.heroImage}/>
                <LinearGradient colors={['rgba(9,47,30,0.90)', 'rgba(9,47,30,0.55)', '#103D2B']}
                  locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.85, y: 1 }} style={s.heroOverlay}>
                  <View style={s.heroCopy}>
                    <Text style={s.heroTitle}>{tr(T.welcome)}</Text>
                    <Text style={s.heroBody}>{tr(T.help)}</Text>
                  </View>
                  <View style={s.heroAvailability}>
                    <View style={[s.dot, { backgroundColor: available ? '#B9E39C' : '#D0D8D0' }]}/>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={s.availabilityTitle}>{tr(available ? T.online : T.offline)}</Text>
                      <Text style={s.availabilityBody}>{tr(available ? T.onlineHelp : T.offlineHelp)}</Text>
                    </View>
                    <Switch accessibilityLabel={tr(T.online)} value={available} onValueChange={setAvailable}
                      trackColor={{ false: '#688074', true: '#A4D187' }} thumbColor={available ? '#FFFFFF' : '#E1ECE0'}/>
                  </View>
                </LinearGradient>
              </View>
            </Animated.View>

            <View style={s.demoLine}>
              <Ionicons name="flask-outline" size={16} color={C.textSecondary}/>
              <Text style={[s.caption, { flex: 1 }]}>{tr(T.showingDemo)}</Text>
            </View>

            <Text style={s.heroTitleDark}>{tr(T.overview)}</Text>
            <View style={s.row}>
              {stat(T.newChats, newChats, 'inbox', 'chatbubbles-outline')}
              {stat(T.newVisits, newVisits, 'visits', 'calendar-outline')}
              {stat(T.upcoming, upcoming, 'schedule', 'time-outline')}
            </View>

            <Text style={s.heroTitleDark}>{tr(T.services)}</Text>
            <View style={s.servicePanel}>
              <View style={s.grid}>
                {SHORTCUTS.map(item => <Pressable key={item.tab} accessibilityRole="button" accessibilityLabel={tr(T[item.tab])}
                  onPress={() => go(item.tab)} style={({ pressed }) => [s.shortcut, pressed && s.pressed]}>
                  <Art index={item.art} size={iconSize}/>
                  <Text style={s.shortcutLabel}>{tr(T[item.tab])}</Text>
                </Pressable>)}
              </View>
            </View>

            <View style={s.sectionRow}>
              <Text style={[s.heroTitleDark, { flex: 1 }]}>{tr(T.recent)}</Text>
              <View style={s.countPill}><Text style={s.countText}>{newRequests.length}</Text></View>
            </View>
            {recent.length ? (
              <View style={s.activityPanel}>
                {recent.map((r, i) => (
                  <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={tr(T[r.topic])}
                    onPress={() => go(r.kind === 'chat' ? 'inbox' : 'visits')}
                    style={({ pressed }) => [s.activityRow, i > 0 && s.activityDivider, pressed && s.pressed]}>
                    <Art index={7} size={46}/>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={s.label}>{tr(T[r.topic])}</Text>
                      <Text style={s.caption}>{tr(T.farmer)} {r.farmer} · {tr(r.kind === 'chat' ? T.remoteFree : T.visitFee)}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={19} color={C.primary}/>
                  </Pressable>
                ))}
              </View>
            ) : <View style={s.card}><Text style={s.body}>{tr(T.empty)}</Text></View>}
            <View style={s.infoLink}>
              <Ionicons name="information-circle-outline" size={17} color={C.textSecondary}/>
              <Text style={[s.caption, { flex: 1 }]}>{tr(T.demoBody)}</Text>
            </View>
          </>
        ) : (
          <View style={s.notice}>
            <Ionicons name="flask-outline" size={20} color={C.primary}/>
            <Text style={[s.caption, { flex: 1 }]}>{tr(T.showingDemo)}</Text>
          </View>
        )}
        {tab === 'inbox' && <VolunteerConsultationInbox
          requests={requests}
          available={available}
          onAvailabilityChange={setAvailable}
          messages={messages}
          onMessage={addMessage}
          onDecision={decide}
          onVoiceCreated={uri => voiceFiles.current.add(uri)}
        />}
        {tab === 'schedule' && <VolunteerScheduleCalendar
          workspace={workspace}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onToggleSlot={toggleSlot}
          chatAvailable={available}
          onChatAvailability={setAvailable}
          onPending={() => go('visits')}
        />}
        {(tab === 'visits' || tab === 'schedule' || tab === 'history') && <VolunteerFieldVisitManager
          key={tab}
          mode={tab}
          requests={requests}
          records={workspace.visits}
          calendar={workspace.calendar}
          selectedDate={tab === 'schedule' ? selectedDate : undefined}
          getIssue={id => appointmentIssue(workspace, id)}
          onDecision={decide}
          onStart={startVisit}
          onComplete={completeVisit}
        />}
        {tab === 'history' && <>
          <Text style={s.heroTitleDark}>{tr(T.chat)}</Text>
          {list(requests.filter(r => r.kind === 'chat' && (r.status === 'completed' || r.status === 'declined')))}
        </>}
        {tab === 'profile' && <>
          <VolunteerProfilePanel profile={volunteerProfile} onSave={saveSampleProfile}/>
          <View style={s.activityPanel}>
            <Pressable accessibilityRole="button" onPress={() => go('ratings')} style={s.activityRow}>
              <Art index={4} size={44}/><Text style={[s.label, { flex: 1 }]}>{tr(T.ratings)}</Text>
              {ratingOverview.average !== null && <View style={s.row}><Ionicons name="star" size={16} color="#C48F2C"/><Text style={s.caption}>{ratingOverview.average.toFixed(1)} ({ratingOverview.count})</Text></View>}
              <Ionicons name="chevron-forward" size={19} color={C.textSecondary}/>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => go('earnings')} style={[s.activityRow, s.activityDivider]}>
              <Art index={5} size={44}/><Text style={[s.label, { flex: 1 }]}>{tr(T.earnings)}</Text><Ionicons name="chevron-forward" size={19} color={C.textSecondary}/>
            </Pressable>
          </View>
          <Text style={s.heroTitleDark}>{tr(T.profileSettings)}</Text>
          <View style={s.card}>
            <Text style={s.caption}>{tr(T.demoBody)}</Text>
            <Pressable accessibilityRole="button" onPress={exit} style={({ pressed }) => [s.exitButton, pressed && s.pressed]}>
              <Ionicons name="log-out-outline" size={22} color={C.error}/>
              <Text style={[s.label, { color: C.error, flex: 1 }]}>{tr(T.exit)}</Text>
              <Ionicons name="chevron-forward" size={18} color={C.error}/>
            </Pressable>
          </View>
        </>}
        {tab === 'ratings' && <VolunteerFeedbackScreen
          requests={requests}
          reviews={feedback}
          onSimulateFeedback={simulateFeedback}
        />}
        {tab === 'earnings' && <VolunteerEarningsScreen
          requests={requests}
          payments={payments}
          onRecord={recordSamplePayment}
          onReceive={receivePayment}
        />}
      </ScrollView>
      <View style={s.bottom}>
        {TABS.map(item => {
          const active = activeBottom === item.tab;
          return <Pressable key={item.tab} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => go(item.tab)} style={s.bottomItem}>
            <View style={[s.navIcon, active && { backgroundColor: C.primaryLight }]}>
              <Ionicons name={item.icon} size={23} color={active ? C.primary : C.textSecondary}/>
            </View>
            <Text style={[s.bottomLabel, { color: active ? C.primary : C.textSecondary, fontWeight: active ? '800' : '600' }]}>{tr(T[item.tab])}</Text>
          </Pressable>;
        })}
      </View>

      <Modal visible={menuOpen} transparent animationType={reduceMotion === false ? 'fade' : 'none'}
        onRequestClose={() => setMenuOpen(false)}>
        <View style={s.drawerOverlay}>
          <SafeAreaView edges={['top', 'bottom', 'left']} style={[s.drawer, { width: Math.min(width * 0.87, 350) }]}>
            <View accessibilityViewIsModal style={{ flex: 1 }}>
              <LinearGradient colors={['#174F36', '#103D2B']} style={s.drawerHeader}>
                <View style={s.drawerHeaderTop}>
                  <View style={s.drawerMark}><Ionicons name="leaf" size={22} color="#F2D58A"/></View>
                  <Text style={s.drawerBrand}>Govi Saviya AI</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={tr(T.closeMenu)}
                    onPress={() => setMenuOpen(false)} style={s.drawerClose}>
                    <Ionicons name="close-outline" color="#FFFFFF" size={26}/>
                  </Pressable>
                </View>
                <Pressable accessibilityRole="button" onPress={() => go('profile')} style={s.drawerProfile}>
                  <Art index={6} size={52}/>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={s.drawerName}>{volunteerProfile.name || tr(T.demoProfile)}</Text>
                    <View style={s.row}>
                      <View style={[s.dot, { backgroundColor: available ? '#A9DF91' : '#C3CBC5' }]}/>
                      <Text style={s.drawerSub}>{tr(available ? T.online : T.offline)}</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={17} color="#E2ECDF"/>
                </Pressable>
              </LinearGradient>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.drawerContent}>
                <Text style={s.drawerSection}>{tr(T.services)}</Text>
                {MENU_LINKS.map(item => {
                  const active = tab === item.tab;
                  const count = item.tab === 'inbox' ? newChats : item.tab === 'visits' ? newVisits : 0;
                  return <Pressable key={item.tab} accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={tr(T[item.tab]) + (count ? ': ' + count : '')}
                    onPress={() => go(item.tab)}
                    style={({ pressed }) => [s.drawerLink, active && s.drawerActive, pressed && s.pressed]}>
                    <View style={[s.drawerLinkIcon, active && { backgroundColor: C.surface }]}>
                      <Ionicons name={item.icon} size={21} color={active ? C.primary : C.textSecondary}/>
                    </View>
                    <Text style={[s.drawerLabel, active && { color: C.primary, fontWeight: '800' }]}>{tr(T[item.tab])}</Text>
                    {count > 0 ? <View style={s.drawerCount}><Text style={s.drawerCountText}>{count}</Text></View>
                      : active ? <Ionicons name="chevron-forward" size={17} color={C.primary}/> : null}
                  </Pressable>;
                })}
                <View style={s.drawerDivider}/>
                <Text style={s.drawerSection}>{tr(T.preferences)}</Text>
                <View style={s.drawerLink}>
                  <View style={s.drawerLinkIcon}><Ionicons name="language-outline" size={21} color={C.textSecondary}/></View>
                  <Text style={s.drawerLabel}>{tr(T.language)}</Text>
                </View>
                <View style={s.drawerLanguages}>
                  {LANGUAGES.map(item => (
                    <Pressable key={item.code} accessibilityRole="button" accessibilityState={{ selected: language === item.code }}
                      onPress={() => setLanguage(item.code)}
                      style={[s.drawerLanguage, language === item.code && s.drawerActive]}>
                      <Text style={[s.drawerLanguageText, language === item.code && { color: C.primary, fontWeight: '800' }]}>{item.label}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={s.drawerLink}>
                  <View style={s.drawerLinkIcon}><Ionicons name={dark ? 'moon-outline' : 'sunny-outline'} size={21} color={C.textSecondary}/></View>
                  <Text style={s.drawerLabel}>{tr(T.darkMode)}</Text>
                  <Switch accessibilityLabel={tr(T.darkMode)} value={dark} onValueChange={() => toggleTheme()}/>
                </View>
                <View style={s.drawerDivider}/>
                <Pressable accessibilityRole="button" onPress={exit} style={[s.drawerLink, { backgroundColor: dark ? '#382B2B' : '#FFF0EC' }]}>
                  <View style={s.drawerLinkIcon}><Ionicons name="log-out-outline" size={21} color={C.error}/></View>
                  <Text style={[s.drawerLabel, { color: C.error }]}>{tr(T.exit)}</Text>
                </Pressable>
              </ScrollView>
              <View style={s.drawerFooter}>
                <Ionicons name="information-circle-outline" color={C.textSecondary} size={17}/>
                <Text style={[s.caption, { flex: 1 }]}>{tr(T.showingDemo)}</Text>
              </View>
            </View>
          </SafeAreaView>
          <Pressable accessibilityRole="button" accessibilityLabel={tr(T.closeMenu)} onPress={() => setMenuOpen(false)}
            style={{ flex: 1 }}/>
        </View>
      </Modal>
    </View>
  );
}

const styles = (C: ReturnType<typeof useAppTheme>['colors'], dark: boolean) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  locked: { flex: 1, padding: 24, gap: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: C.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: C.surface, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.border },
  brandMark: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#103D2B', alignItems: 'center', justifyContent: 'center' },
  brandText: { color: C.text, fontSize: 21, lineHeight: 26, fontWeight: '900', letterSpacing: -0.5 },
  brandAI: { color: dark ? '#E8C875' : '#9A721E' },
  headerSubtitle: { color: C.textSecondary, fontSize: 12, lineHeight: 17, fontWeight: '600' },
  headerTitle: { color: C.text, fontSize: 21, lineHeight: 28, fontWeight: '800' },
  headerAvatar: { padding: 2, borderRadius: 17, borderColor: C.border, borderWidth: 1 },
  headerIcon: { width: 44, height: 44, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 25, gap: 16 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 13, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, padding: 11 },
  demoLine: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 3 },
  card: { backgroundColor: C.surface, borderRadius: 20, borderColor: C.border, borderWidth: 1, padding: 15, gap: 12 },
  hero: { minHeight: 220, borderRadius: 25, overflow: 'hidden', backgroundColor: '#103D2B' },
  heroImage: { position: 'absolute', width: '100%', height: '100%' },
  heroOverlay: { minHeight: 220, justifyContent: 'space-between', padding: 18, gap: 20 },
  heroCopy: { maxWidth: '93%', gap: 8 },
  heroTitle: { color: '#FFFFFF', fontSize: 28, fontWeight: '900', lineHeight: 36, letterSpacing: -0.4 },
  heroBody: { color: '#E0EFDF', fontSize: 14, lineHeight: 21 },
  heroAvailability: { borderWidth: 1, borderColor: '#FFFFFF35', borderRadius: 16, backgroundColor: 'rgba(6,31,20,0.68)', padding: 12, flexDirection: 'row', alignItems: 'center', gap: 9 },
  availabilityTitle: { color: '#FFFFFF', fontSize: 14, lineHeight: 20, fontWeight: '800' },
  availabilityBody: { color: '#D5E6D9', fontSize: 11, lineHeight: 16 },
  heroTitleDark: { color: C.text, fontSize: 21, fontWeight: '900', lineHeight: 29, letterSpacing: -0.25 },
  heading: { color: C.text, fontSize: 17, lineHeight: 23, fontWeight: '800' },
  label: { color: C.text, fontSize: 14, lineHeight: 21, fontWeight: '700' },
  body: { color: C.textSecondary, fontSize: 14, lineHeight: 21 },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  pressed: { opacity: 0.69 },
  stat: { flex: 1, minHeight: 119, alignSelf: 'stretch', borderRadius: 17, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, padding: 11, gap: 7 },
  statIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: C.primaryLight },
  statNumber: { color: C.text, fontSize: 28, lineHeight: 33, fontWeight: '900' },
  statLabel: { color: C.textSecondary, fontSize: 11, lineHeight: 16, fontWeight: '600' },
  servicePanel: { borderRadius: 23, paddingVertical: 12, paddingHorizontal: 6, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  shortcut: { width: '33.333%', minHeight: 108, alignItems: 'center', justifyContent: 'flex-start', paddingHorizontal: 3, paddingVertical: 4, gap: 8 },
  shortcutLabel: { fontSize: 12, fontWeight: '700', lineHeight: 18, color: C.text, textAlign: 'center' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  countPill: { minWidth: 30, height: 30, paddingHorizontal: 7, backgroundColor: C.primaryLight, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  countText: { color: C.primary, fontSize: 14, fontWeight: '800' },
  activityPanel: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 20, paddingHorizontal: 13 },
  activityRow: { minHeight: 72, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 10 },
  activityDivider: { borderTopWidth: 1, borderTopColor: C.border },
  infoLink: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 3, gap: 7 },
  requestHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pill: { alignSelf: 'flex-start', maxWidth: '50%', borderRadius: 10, padding: 7 },
  pillText: { fontSize: 11, lineHeight: 16, fontWeight: '800' },
  action: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 13, padding: 10, backgroundColor: C.header },
  outline: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  actionText: { color: C.onHeader, fontSize: 13, lineHeight: 19, flexShrink: 1, fontWeight: '700', textAlign: 'center' },
  filters: { gap: 7 },
  filter: { borderRadius: 20, borderWidth: 1, borderColor: C.border, paddingHorizontal: 13, paddingVertical: 10, backgroundColor: C.surface },
  profileHero: { overflow: 'hidden', borderRadius: 23, backgroundColor: '#103D2B' },
  profileGradient: { padding: 24, gap: 10, alignItems: 'center' },
  exitButton: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 49, padding: 12, borderRadius: 13, borderWidth: 1, borderColor: C.border, backgroundColor: dark ? '#382B2B' : '#FFF0EC' },
  bottom: { flexDirection: 'row', paddingHorizontal: 8, paddingTop: 8, paddingBottom: 7, gap: 2, backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.border },
  bottomItem: { flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 2, minHeight: 53 },
  navIcon: { width: 49, height: 32, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  bottomLabel: { fontSize: 11, lineHeight: 16, textAlign: 'center' },
  drawerOverlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(6, 23, 15, 0.58)' },
  drawer: { backgroundColor: C.surface, borderTopRightRadius: 22, borderBottomRightRadius: 22, overflow: 'hidden', elevation: 14 },
  drawerHeader: { paddingHorizontal: 15, paddingVertical: 17, gap: 19 },
  drawerHeaderTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  drawerMark: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  drawerBrand: { flex: 1, color: '#FFFFFF', fontSize: 19, fontWeight: '900' },
  drawerClose: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' },
  drawerProfile: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.09)' },
  drawerName: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', lineHeight: 22 },
  drawerSub: { flex: 1, color: '#DFECD9', fontSize: 11, lineHeight: 17 },
  drawerContent: { padding: 12, gap: 3, paddingBottom: 20 },
  drawerSection: { fontSize: 12, fontWeight: '800', color: C.textSecondary, marginHorizontal: 8, marginTop: 9, marginBottom: 7 },
  drawerLink: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 13, paddingVertical: 6, paddingHorizontal: 8, borderWidth: 1, borderColor: 'transparent' },
  drawerActive: { backgroundColor: C.primaryLight, borderColor: C.primary },
  drawerLinkIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center' },
  drawerLabel: { flex: 1, color: C.text, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  drawerCount: { minWidth: 25, height: 25, borderRadius: 9, paddingHorizontal: 5, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' },
  drawerCountText: { color: C.primary, fontSize: 12, fontWeight: '800' },
  drawerDivider: { borderTopWidth: 1, borderColor: C.border, marginVertical: 10, marginHorizontal: 6 },
  drawerLanguages: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginHorizontal: 8, marginBottom: 7 },
  drawerLanguage: { flex: 1, minWidth: 65, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 5 },
  drawerLanguageText: { color: C.text, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  drawerFooter: { flexDirection: 'row', alignItems: 'center', padding: 13, gap: 8, borderTopWidth: 1, borderColor: C.border, backgroundColor: C.surface },

});