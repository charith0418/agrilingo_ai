import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { appConfig } from '@/constants/config';
import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import FieldBoundaryMap from '@/components/government/FieldBoundaryMap';
import FieldMeasurementScreen from '@/screens/FieldMeasurementScreen';
import { canApproveDemo, canRequestDemoCorrection, createOfficerDemoCases, decideDemo, differenceNeedsNote, readAcres, type DemoCase, type OfficerCaseStatus } from '@/services/officerInspectionDemo';

type Copy = readonly [string, string, string];
type IconName = keyof typeof Ionicons.glyphMap;
type Filter = 'all' | OfficerCaseStatus;
const FIELD = require('../assets/paddy-field.jpg');
const GREEN = '#103D2B';
const T = {
  title: ['Officer workspace', 'නිලධාරී කාර්ය පුවරුව', 'அதிகாரி பணியிடம்'],
  back: ['Back', 'ආපසු', 'பின்'],
  subtitle: ['Field inspection and verification', 'කුඹුරු පරීක්ෂාව සහ තහවුරු කිරීම', 'வயல் பார்வை மற்றும் சரிபார்ப்பு'],
  demo: ['DEVELOPMENT DEMO — fictional cases only', 'සංවර්ධන ආදර්ශය — කල්පිත ඉල්ලීම් පමණි', 'மேம்பாட்டு மாதிரி — கற்பனை கோரிக்கைகள் மட்டும்'],
  demoBody: ['This workspace cannot access real farmers, assign visits, approve government registration or unlock subsidies. Changes reset when you leave.', 'මෙම කාර්ය පුවරුවෙන් සැබෑ ගොවීන්ට පිවිසීම, හමු පැවරීම, රාජ්‍ය අනුමැතිය හෝ සහනාධාර ලබාදීම සිදු නොවේ. පිටවීමේදී වෙනස්කම් නැවත සකස් වේ.', 'இந்தப் பணியிடத்தால் உண்மையான விவசாயிகளை அணுகவோ வருகைகளை ஒதுக்கவோ அரச பதிவை அங்கீகரிக்கவோ மானியத்தைத் திறக்கவோ முடியாது. வெளியேறும்போது மாற்றங்கள் மீட்டமைக்கப்படும்.'],
  locked: ['Officer service is not connected', 'නිලධාරී සේවාව සම්බන්ධ කර නැත', 'அதிகாரி சேவை இணைக்கப்படவில்லை'],
  lockedBody: ['Real officer access requires authorized backend authentication. This preview opens only in a development build using mock services.', 'සැබෑ නිලධාරී පිවිසුමට බලයලත් පසුබිම් පද්ධතියේ තහවුරු කිරීම අවශ්‍යයි. මෙම ආදර්ශය විවෘත වන්නේ ආදර්ශ සේවා භාවිත කරන සංවර්ධන අනුවාදයේ පමණි.', 'உண்மையான அதிகாரி அணுகலுக்கு அங்கீகரிக்கப்பட்ட பின்தள உள்நுழைவு தேவை. போலிச் சேவைகள் கொண்ட மேம்பாட்டு பதிப்பில் மட்டுமே இந்த மாதிரி திறக்கும்.'],
  all: ['All cases', 'සියලු ඉල්ලීම්', 'அனைத்து கோரிக்கைகள்'],
  awaiting: ['Awaiting inspection', 'පරීක්ෂාව බලාපොරොත්තුවෙන්', 'பார்வைக்காக காத்திருக்கிறது'],
  reviewing: ['Inspection in progress', 'පරීක්ෂාව වෙමින්', 'பார்வை நடைபெறுகிறது'],
  correction: ['Corrections requested', 'නිවැරදි කිරීම් ඉල්ලා ඇත', 'திருத்தங்கள் கோரப்பட்டன'],
  approved: ['Demo approved', 'ආදර්ශ අනුමැතිය', 'மாதிரி அங்கீகாரம்'],
  applications: ['Assigned sample applications', 'ආදර්ශ අයදුම්පත්', 'மாதிரி விண்ணப்பங்கள்'],
  empty: ['No cases in this category.', 'මෙම කාණ්ඩයේ ඉල්ලීම් නැත.', 'இந்தப் பிரிவில் கோரிக்கைகள் இல்லை.'],
  farmer: ['Sample farmer', 'ආදර්ශ ගොවියා', 'மாதிரி விவசாயி'],
  field: ['Sample paddy field', 'ආදර්ශ කුඹුර', 'மாதிரி வயல்'],
  declared: ['Declared area', 'ගොවියා සඳහන් කළ වපසරිය', 'தெரிவித்த பரப்பளவு'],
  estimate: ['Calculated estimate', 'ගණනය කළ ඇස්තමේන්තුව', 'கணக்கிட்ட மதிப்பீடு'],
  verified: ['Officer demo measurement', 'නිලධාරී ආදර්ශ මැනුම', 'அதிகாரி மாதிரி அளவீடு'],
  acres: ['acres', 'අක්කර', 'ஏக்கர்'],
  details: ['View inspection', 'පරීක්ෂාව බලන්න', 'பார்வை விவரங்கள்'],
  location: ['Field location', 'කුඹුරු ස්ථානය', 'வயல் இடம்'],
  mapWarning: ['Illustrative boundary on a real map. This is not an actual farmer property or visit destination.', 'සැබෑ සිතියමක ආදර්ශ මායිමකි. මෙය සැබෑ ගොවියෙකුගේ ඉඩමක් හෝ හමුවීමේ ගමනාන්තයක් නොවේ.', 'உண்மையான வரைபடத்தில் மாதிரி எல்லை. இது உண்மையான விவசாயி நிலமோ பார்வை இடமோ அல்ல.'],
  webMap: ['Satellite map is available in the mobile app.', 'චන්ද්‍රිකා සිතියම ජංගම යෙදුමේ ඇත.', 'செயற்கைக்கோள் வரைபடம் கைபேசி செயலியில் உள்ளது.'],
  route: ['Directions require a real assigned field', 'ගමන් මාර්ගයට සැබෑ පවරා ඇති කුඹුරක් අවශ්‍යයි', 'வழிகாட்டலுக்கு உண்மையான ஒதுக்கப்பட்ட வயல் தேவை'],
  start: ['Start demo field inspection', 'ආදර්ශ කුඹුරු පරීක්ෂාව අරඹන්න', 'மாதிரி வயல் பார்வையைத் தொடங்கவும்'],
  restart: ['Reopen sample inspection', 'ආදර්ශ පරීක්ෂාව නැවත අරඹන්න', 'மாதிரி பார்வையை மீண்டும் தொடங்கு'],
  checklist: ['Inspection checklist', 'පරීක්ෂණ ලැයිස්තුව', 'பார்வை பட்டியல்'],
  visited: ['Simulate completing the field visit and boundary check', 'කුඹුරු හමුව සහ මායිම් පරීක්ෂාව සම්පූර්ණ කිරීම ආදර්ශයට ගන්න', 'வயல் பார்வை மற்றும் எல்லைச் சரிபார்ப்பை முடித்ததாக மாதிரி செய்யவும்'],
  rights: ['Simulate checking cultivation rights and records', 'වගා අයිතිවාසිකම් හා ලේඛන පරීක්ෂාව ආදර්ශයට ගන්න', 'பயிரிடும் உரிமை மற்றும் பதிவுகளைச் சரிபார்த்ததாக மாதிரி செய்யவும்'],
  measured: ['Measured cultivation area (acres)', 'මැනූ වගා වපසරිය (අක්කර)', 'அளவிட்ட பயிரிடும் பரப்பு (ஏக்கர்)'],
  measure: ['Try field measurement', 'කුඹුරු මැනීම අත්හදා බලන්න', 'வயல் அளவீட்டை முயலவும்'],
  measureNote: ['Practice with the map or GPS tool. Only the entered area is used in this demo decision; no boundary or GPS data is saved.', 'සිතියම් හෝ GPS මෙවලම අත්හදා බලන්න. මෙම ආදර්ශ තීරණයට වපසරිය පමණක් භාවිත වේ; මායිම් හෝ GPS දත්ත සුරැකෙන්නේ නැත.', 'வரைபடம் அல்லது GPS கருவியை முயலவும். இந்த மாதிரி முடிவுக்கு பரப்பு மட்டுமே பயன்படும்; எல்லை அல்லது GPS தரவு சேமிக்கப்படாது.'],
  difference: ['Difference from mapped estimate', 'සිතියම් ඇස්තමේන්තුවෙන් වෙනස', 'வரைபட மதிப்பீட்டிலிருந்து வேறுபாடு'],
  declaredDifference: ['Difference from declared area', 'සඳහන් කළ වපසරියෙන් වෙනස', 'தெரிவித்த பரப்பிலிருந்து வேறுபாடு'],
  badArea: ['Enter a positive acreage.', 'ධන අක්කර අගයක් ඇතුළත් කරන්න.', 'நேர்மறை ஏக்கர் அளவை உள்ளிடவும்.'],
  photo: ['Sample inspection photo (optional)', 'ආදර්ශ පරීක්ෂණ ඡායාරූපය (අනිවාර්ය නැත)', 'மாதிரி பார்வை படம் (விருப்பம்)'],
  photoHelp: ['Use a test image without personal information. It is previewed on this screen only; the device picker may retain a cached copy.', 'පෞද්ගලික විස්තර නැති ආදර්ශ ඡායාරූපයක් භාවිත කරන්න. එය මෙම තිරයේ පමණක් පෙන්වයි; උපාංග තේරීම් සේවාව පිටපතක් තබාගත හැක.', 'தனிப்பட்ட விவரம் இல்லாத சோதனைப் படத்தைப் பயன்படுத்தவும். இந்தத் திரையில் மட்டும் காட்டப்படும்; சாதனம் தற்காலிகப் பிரதியை வைத்திருக்கலாம்.'],
  camera: ['Take photo', 'ඡායාරූපයක් ගන්න', 'படம் எடு'],
  gallery: ['Choose photo', 'ඡායාරූපයක් තෝරන්න', 'படத்தை தேர்வு செய்'],
  remove: ['Remove photo', 'ඡායාරූපය ඉවත් කරන්න', 'படத்தை நீக்கு'],
  photoError: ['Photo unavailable or permission denied.', 'ඡායාරූපය ලබාගත නොහැක හෝ අවසර නැත.', 'படம் கிடைக்கவில்லை அல்லது அனுமதி இல்லை.'],
  notes: ['Inspection notes / reason for correction', 'පරීක්ෂණ සටහන් / නිවැරදි කිරීමේ හේතුව', 'பார்வை குறிப்புகள் / திருத்தக் காரணம்'],
  notesHint: ['Enter sample inspection findings', 'ආදර්ශ පරීක්ෂණ සටහන් ඇතුළත් කරන්න', 'மாதிரி பார்வை குறிப்புகளை உள்ளிடுங்கள்'],
  noteRequired: ['Explain the measured area difference to approve this sample. A correction also needs a reason.', 'මෙම ආදර්ශය අනුමත කිරීමට වපසරියෙහි වෙනස පැහැදිලි කරන්න. නිවැරදි කිරීමකටද හේතුවක් අවශ්‍යයි.', 'இந்த மாதிரியை அங்கீகரிக்க பரப்பு வேறுபாட்டை விளக்கவும். திருத்தத்திற்கும் காரணம் தேவை.'],
  requirements: ['Complete both checks and enter a valid measured area before marking this sample approved.', 'ආදර්ශය අනුමත කිරීමට පෙර පරීක්ෂා දෙකම සම්පූර්ණ කර වලංගු මැනූ වපසරිය ඇතුළත් කරන්න.', 'மாதிரியை அங்கீகரிக்கும் முன் இரு சரிபார்ப்புகளையும் முடித்து சரியான அளவிட்ட பரப்பை உள்ளிடவும்.'],
  approve: ['Approve sample inspection', 'ආදර්ශ පරීක්ෂාව අනුමත කරන්න', 'மாதிரி பார்வையை அங்கீகரிக்கவும்'],
  correct: ['Request sample correction', 'ආදර්ශ නිවැරදි කිරීමක් ඉල්ලන්න', 'மாதிரி திருத்தத்தைக் கோரவும்'],
  confirm: ['Confirm demo decision', 'ආදර්ශ තීරණය තහවුරු කරන්න', 'மாதிரி முடிவை உறுதிசெய்'],
  confirmBody: ['This updates a fictional case on this screen only. No real farmer or government record changes.', 'මෙය මෙම තිරයේ කල්පිත ඉල්ලීමක් පමණක් වෙනස් කරයි. සැබෑ ගොවි හෝ රාජ්‍ය වාර්තාවක් වෙනස් නොවේ.', 'இது இந்தத் திரையின் கற்பனை கோரிக்கையை மட்டும் மாற்றும். உண்மையான விவசாயி அல்லது அரச பதிவு மாறாது.'],
  cancel: ['Cancel', 'අවලංගු කරන්න', 'ரத்துசெய்'],
  success: ['Sample decision saved', 'ආදර්ශ තීරණය සුරැකී ඇත', 'மாதிரி முடிவு சேமிக்கப்பட்டது'],
  subsidy: ['Real subsidy eligibility remains unverified', 'සැබෑ සහනාධාර සුදුසුකම් තහවුරු කර නැත', 'உண்மையான மானியத் தகுதி சரிபார்க்கப்படவில்லை'],
  notAvailable: ['Not entered', 'ඇතුළත් කර නැත', 'உள்ளிடப்படவில்லை'],
  error: ['Check the required inspection details.', 'අවශ්‍ය පරීක්ෂණ විස්තර පරීක්ෂා කරන්න.', 'தேவையான பார்வை விவரங்களைச் சரிபார்க்கவும்.'],
} as const;

const FILTERS: Filter[] = ['all', 'awaiting', 'reviewing', 'correction', 'approved'];
const STATUS_ICONS: Record<OfficerCaseStatus, IconName> = {
  awaiting: 'time-outline', reviewing: 'clipboard-outline', correction: 'alert-circle-outline', approved: 'checkmark-circle-outline',
};

export default function AgriculturalOfficerDashboardScreen() {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const tr = (copy: Copy) => copy[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C), [C]);
  const enabled = __DEV__ && appConfig.useMockApi;
  const [cases, setCases] = useState(createOfficerDemoCases);
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [measureOpen, setMeasureOpen] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoLock = useRef(false);
  const [decision, setDecision] = useState<'approved' | 'correction' | null>(null);
  const active = cases.find(c => c.id === selected) ?? null;
  const visible = filter === 'all' ? cases : cases.filter(c => c.status === filter);
  const warn = dark ? '#F5C981' : '#855719';
  const warnBg = dark ? '#3E3321' : '#FCF0D8';
  const red = dark ? '#FFB4AA' : '#B23C31';
  const redBg = dark ? '#442927' : '#FCE5E1';

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selected) { setSelected(null); return true; }
      return false;
    });
    return () => subscription.remove();
  }, [selected]));

  function back() {
    if (selected) { setSelected(null); return; }
    if (router.canGoBack()) router.back();
    else router.replace('/government-services' as Href);
  }

  function patch(id: string, value: Partial<DemoCase>) {
    if (!enabled) return;
    setCases(old => old.map(c => c.id === id ? { ...c, ...value } : c));
  }

  async function pickPhoto(camera: boolean) {
    if (!enabled || !active || active.status !== 'reviewing' || photoLock.current) return;
    const id = active.id;
    photoLock.current = true;
    setPhotoBusy(true);
    try {
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) { Alert.alert(tr(T.photoError)); return; }
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6, exif: false })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, exif: false });
      if (!result.canceled && result.assets[0]?.uri) patch(id, { photoUri: result.assets[0].uri });
    } catch {
      Alert.alert(tr(T.photoError));
    } finally {
      photoLock.current = false;
      setPhotoBusy(false);
    }
  }

  function applyDecision() {
    if (!enabled || !active || !decision) return;
    try {
      const next = decideDemo(active, decision);
      setCases(old => old.map(c => c.id === next.id ? next : c));
      setDecision(null);
    } catch {
      setDecision(null);
      Alert.alert(tr(T.error));
    }
  }

  function action(label: Copy, icon: IconName, onPress: () => void, outline = false, disabled = false) {
    return (
      <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
        style={({ pressed }) => [s.button, outline && s.outline, (pressed || disabled) && { opacity: 0.48 }]}>
        <Ionicons name={icon} size={21} color={outline ? C.primary : C.onHeader} />
        <Text style={[s.buttonText, outline && { color: C.primary }]}>{tr(label)}</Text>
      </Pressable>
    );
  }

  function pill(value: OfficerCaseStatus) {
    const color = value === 'approved' ? C.primary : value === 'correction' ? red : warn;
    const bg = value === 'approved' ? C.primaryLight : value === 'correction' ? redBg : warnBg;
    return <View style={[s.pill, { backgroundColor: bg }]}><Ionicons name={STATUS_ICONS[value]} color={color} size={16} /><Text style={[s.pillText, { color }]}>{tr(T[value])}</Text></View>;
  }

  function stat(label: Copy, value: string) {
    return <View style={s.stat}><Text style={s.caption}>{tr(label)}</Text><Text style={s.value}>{value}</Text></View>;
  }

  function check(label: Copy, value: boolean, onChange: () => void) {
    return (
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: value }} onPress={onChange} style={s.check}>
        <Ionicons name={value ? 'checkbox' : 'square-outline'} size={25} color={C.primary} />
        <Text style={[s.body, { flex: 1, color: C.text }]}>{tr(label)}</Text>
      </Pressable>
    );
  }

  const n = active ? readAcres(active.checkedAcres) : null;
  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={s.screen}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr(T.back)} onPress={back} style={s.back}><Ionicons name="arrow-back" size={25} color="#FFF" /></Pressable>
        <Text style={s.title}>{tr(T.title)}</Text>
        <Ionicons name="shield-checkmark-outline" color="#EAC879" size={25} />
      </View>
      <ScrollView key={selected ?? 'list'} style={{ flex: 1, backgroundColor: C.background }}
        contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!enabled ? (
          <View style={s.card}><Ionicons name="lock-closed-outline" size={40} color={C.primary} /><Text style={s.heading}>{tr(T.locked)}</Text><Text style={s.body}>{tr(T.lockedBody)}</Text>{action(T.back, 'arrow-back', back, true)}</View>
        ) : (
          <>
            <View style={[s.notice, { backgroundColor: warnBg }]}><Ionicons name="flask-outline" size={23} color={warn} /><View style={{ flex: 1, gap: 4 }}><Text style={[s.noticeTitle, { color: warn }]}>{tr(T.demo)}</Text><Text style={s.body}>{tr(T.demoBody)}</Text></View></View>
            {!active ? (
              <>
                <Image source={FIELD} resizeMode="cover" style={s.heroPhoto} />
                <LinearGradient colors={['#205B3A', '#103D2B']} style={s.hero}>
                  <Ionicons name="people-outline" size={35} color="#EAC879" />
                  <Text style={s.heroTitle}>{tr(T.subtitle)}</Text>
                </LinearGradient>
                <View style={s.metrics}>
                  {(['awaiting', 'reviewing', 'approved'] as const).map(item => (
                    <Pressable key={item} accessibilityRole="button" onPress={() => setFilter(item)} style={[s.metric, filter === item && { borderColor: C.primary }]}>
                      <Ionicons name={STATUS_ICONS[item]} color={C.primary} size={24} />
                      <Text style={s.metricNumber}>{cases.filter(c => c.status === item).length}</Text>
                      <Text style={s.metricLabel}>{tr(T[item])}</Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={s.heading}>{tr(T.applications)}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>
                  {FILTERS.map(item => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: filter === item }}
                    onPress={() => setFilter(item)} style={[s.filter, filter === item && { backgroundColor: C.primaryLight, borderColor: C.primary }]}>
                    <Text style={[s.caption, { color: filter === item ? C.primary : C.text }]}>{tr(T[item])}</Text>
                  </Pressable>)}
                </ScrollView>
                {!visible.length && <View style={s.card}><Text style={s.body}>{tr(T.empty)}</Text></View>}
                {visible.map(c => (
                  <Pressable key={c.id} accessibilityRole="button" onPress={() => setSelected(c.id)} style={s.card}>
                    <View style={s.caseTop}>
                      <View style={s.avatar}><Ionicons name="person-outline" size={24} color={C.primary} /></View>
                      <View style={{ flex: 1, gap: 3 }}><Text style={s.heading}>{tr(T.farmer)} {c.sampleNumber}</Text><Text style={s.caption}>{c.id} · {tr(T.field)} {c.sampleNumber}</Text></View>
                      <Ionicons name="chevron-forward" size={22} color={C.textSecondary} />
                    </View>
                    {pill(c.status)}
                    <View style={s.metrics}>{stat(T.declared, c.declaredAcres.toFixed(2) + ' ' + tr(T.acres))}{stat(T.estimate, c.estimatedAcres.toFixed(2) + ' ' + tr(T.acres))}</View>
                    <Text style={[s.noticeTitle, { color: C.primary }]}>{tr(T.details)}</Text>
                  </Pressable>
                ))}
              </>
            ) : (
              <>
                <View style={s.card}>
                  <View style={s.caseTop}><View style={s.avatar}><Ionicons name="person-outline" size={26} color={C.primary} /></View><View style={{ flex: 1, gap: 4 }}><Text style={s.heading}>{tr(T.farmer)} {active.sampleNumber}</Text><Text style={s.caption}>{active.id}</Text></View></View>
                  {pill(active.status)}
                  <View style={s.metrics}>{stat(T.declared, active.declaredAcres.toFixed(2) + ' ' + tr(T.acres))}{stat(T.estimate, active.estimatedAcres.toFixed(2) + ' ' + tr(T.acres))}</View>
                  {active.status === 'approved' && stat(T.verified, (n ?? 0).toFixed(2) + ' ' + tr(T.acres))}
                </View>
                <View style={s.card}>
                  <Text style={s.heading}>{tr(T.location)}</Text>
                  <FieldBoundaryMap key={active.id} points={active.boundary} center={active.boundary[0] ?? null}
                    centerRequest={0} editable={false} showPolygon onPoint={() => undefined} unavailableLabel={tr(T.webMap)} />
                  <Text style={s.caption}>{tr(T.mapWarning)}</Text>
                  <View style={s.lockRow}><Ionicons name="lock-closed-outline" color={C.textSecondary} size={19} /><Text style={[s.caption, { flex: 1 }]}>{tr(T.route)}</Text></View>
                </View>
                {active.status === 'awaiting' || active.status === 'correction' ? (
                  <>
                    {active.status === 'correction' && <View style={s.card}><Text style={s.heading}>{tr(T.notes)}</Text><Text style={s.body}>{active.note}</Text></View>}
                    {action(active.status === 'awaiting' ? T.start : T.restart, 'clipboard-outline', () => patch(active.id, {
                      status: 'reviewing', visited: false, rightsChecked: false, checkedAcres: '', note: '', photoUri: null,
                    }))}
                  </>
                ) : active.status === 'approved' ? (
                  <View style={s.card}>
                    <View style={s.success}><Ionicons name="checkmark-circle" size={42} color={C.primary} /><Text style={s.heading}>{tr(T.success)}</Text></View>
                    <Text style={s.body}>{tr(T.subsidy)}</Text>
                    {active.note ? <Text style={s.body}>{active.note}</Text> : null}
                    {active.photoUri && <Image source={{ uri: active.photoUri }} style={s.photo} resizeMode="cover" />}
                  </View>
                ) : (
                  <>
                    <View style={s.card}>
                      <Text style={s.heading}>{tr(T.checklist)}</Text>
                      {check(T.visited, active.visited, () => patch(active.id, { visited: !active.visited }))}
                      {check(T.rights, active.rightsChecked, () => patch(active.id, { rightsChecked: !active.rightsChecked }))}
                    </View>
                    <View style={s.card}>
                      <Text style={s.heading}>{tr(T.measured)}</Text>
                      {action(T.measure, 'map-outline', () => setMeasureOpen(true), true, photoBusy)}
                      <Text style={s.caption}>{tr(T.measureNote)}</Text>
                      <TextInput accessibilityLabel={tr(T.measured)} value={active.checkedAcres}
                        onChangeText={value => patch(active.id, { checkedAcres: value })}
                        keyboardType="decimal-pad" maxLength={12} placeholder="0.00" placeholderTextColor={C.textSecondary} style={s.input} />
                      {active.checkedAcres.trim() && n === null ? <Text style={[s.caption, { color: red }]}>{tr(T.badArea)}</Text> : null}
                      {n !== null && <>{stat(T.difference, (n - active.estimatedAcres).toFixed(2) + ' ' + tr(T.acres))}{stat(T.declaredDifference, (n - active.declaredAcres).toFixed(2) + ' ' + tr(T.acres))}</>}
                    </View>
                    <View style={s.card}>
                      <Text style={s.heading}>{tr(T.photo)}</Text>
                      <Text style={s.caption}>{tr(T.photoHelp)}</Text>
                      {active.photoUri && <><Image source={{ uri: active.photoUri }} resizeMode="cover" style={s.photo} />{action(T.remove, 'trash-outline', () => patch(active.id, { photoUri: null }), true, photoBusy)}</>}
                      <View style={s.metrics}><View style={{ flex: 1 }}>{action(T.camera, 'camera-outline', () => void pickPhoto(true), true, photoBusy)}</View><View style={{ flex: 1 }}>{action(T.gallery, 'image-outline', () => void pickPhoto(false), true, photoBusy)}</View></View>
                      {photoBusy && <ActivityIndicator color={C.primary} />}
                    </View>
                    <View style={s.card}>
                      <Text style={s.heading}>{tr(T.notes)}</Text>
                      <TextInput accessibilityLabel={tr(T.notes)} multiline textAlignVertical="top" maxLength={500} value={active.note}
                        onChangeText={note => patch(active.id, { note })} placeholder={tr(T.notesHint)} placeholderTextColor={C.textSecondary} style={[s.input, { minHeight: 100 }]} />
                      {differenceNeedsNote(active) && !active.note.trim() && <Text style={[s.caption, { color: warn }]}>{tr(T.noteRequired)}</Text>}
                      <Text style={s.caption}>{tr(T.requirements)}</Text>
                      {action(T.approve, 'shield-checkmark-outline', () => setDecision('approved'), false, !canApproveDemo(active) || photoBusy)}
                      {action(T.correct, 'alert-circle-outline', () => setDecision('correction'), true, !canRequestDemoCorrection(active) || photoBusy)}
                    </View>
                  </>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>
      <Modal visible={enabled && measureOpen && active?.status === 'reviewing'} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setMeasureOpen(false)}>
        {enabled && measureOpen && active?.status === 'reviewing' && (
          <FieldMeasurementScreen initialCenter={active.boundary[0] ?? null} onClose={() => setMeasureOpen(false)}
            onConfirm={value => {
              patch(active.id, { checkedAcres: String(Number(value.acres.toFixed(value.acres < 0.01 ? 5 : 3))) });
              setMeasureOpen(false);
            }} />
        )}
      </Modal>
      <Modal visible={enabled && decision !== null && active !== null} transparent animationType="fade" onRequestClose={() => setDecision(null)}>
        <View style={s.overlay}>
          <View style={s.dialog}>
            <Ionicons name="shield-outline" size={36} color={C.primary} />
            <Text style={s.heading}>{tr(T.confirm)}</Text>
            <Text style={s.body}>{tr(T.confirmBody)}</Text>
            {decision && action(decision === 'approved' ? T.approve : T.correct, 'checkmark-outline', applyDecision)}
            {action(T.cancel, 'close-outline', () => setDecision(null), true)}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = (C: ReturnType<typeof useAppTheme>['colors']) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: GREEN },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  back: { width: 44, height: 44, borderRadius: 15, backgroundColor: '#FFFFFF20', alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: '#FFF', fontSize: 21, fontWeight: '800', lineHeight: 29 },
  content: { padding: 15, paddingBottom: 30, gap: 13 },
  heroPhoto: { height: 112, width: '100%', borderTopLeftRadius: 20, borderTopRightRadius: 20, marginBottom: -13 },
  hero: { padding: 17, gap: 8, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  heroTitle: { fontSize: 23, lineHeight: 32, fontWeight: '800', color: '#FFF' },
  metrics: { flexDirection: 'row', gap: 8 },
  metric: { flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 15, padding: 11, gap: 5, alignItems: 'center' },
  metricNumber: { fontSize: 25, lineHeight: 31, fontWeight: '800', color: C.text },
  metricLabel: { fontSize: 11, lineHeight: 17, textAlign: 'center', color: C.textSecondary },
  filters: { gap: 8, paddingBottom: 2 },
  filter: { borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, paddingHorizontal: 12, paddingVertical: 10 },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 19, padding: 15, gap: 12 },
  stat: { flex: 1, padding: 11, borderRadius: 13, backgroundColor: C.background, gap: 5 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' },
  caseTop: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  heading: { fontSize: 17, lineHeight: 24, fontWeight: '800', color: C.text },
  body: { fontSize: 14, lineHeight: 22, color: C.textSecondary },
  caption: { fontSize: 12, lineHeight: 19, color: C.textSecondary },
  value: { fontSize: 17, lineHeight: 24, fontWeight: '800', color: C.text },
  pill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, maxWidth: '100%' },
  pillText: { fontSize: 12, lineHeight: 18, fontWeight: '700', flexShrink: 1 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 15, padding: 12 },
  noticeTitle: { fontSize: 13, lineHeight: 19, fontWeight: '800' },
  button: { minHeight: 50, borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.header },
  outline: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  buttonText: { fontSize: 14, lineHeight: 21, flexShrink: 1, fontWeight: '700', textAlign: 'center', color: C.onHeader },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, backgroundColor: C.background, borderRadius: 12 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 11, borderWidth: 1, borderColor: C.border, borderRadius: 12 },
  input: { backgroundColor: C.background, borderWidth: 1, borderColor: C.border, color: C.text, fontSize: 16, minHeight: 50, padding: 12, borderRadius: 13 },
  photo: { width: '100%', height: 175, borderRadius: 13, backgroundColor: C.background },
  success: { alignItems: 'center', gap: 9 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 22 },
  dialog: { backgroundColor: C.surface, borderRadius: 22, padding: 20, gap: 14 },
});
