import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/context/ThemeContext';
import { useSession } from '@/context/SessionContext';
import { useTranslation } from '@/context/LanguageContext';
import { clearRegistrationPreview, getRegistrationPreview, type RegistrationPreview } from '@/services/governmentRegistrationPreview';

const FIELD = require('../assets/paddy-field.jpg');
const GREEN = '#103D2B';
type Copy = readonly [string, string, string];
type IconName = keyof typeof Ionicons.glyphMap;
type Sample = 'review' | 'inspection' | 'correction' | 'approved';

const T = {
  title: ['Field verification', 'කුඹුර තහවුරු කිරීම', 'வயல் சரிபார்ப்பு'],
  back: ['Back', 'ආපසු', 'பின்'],
  hero: ['My registration status', 'මගේ ලියාපදිංචි තත්ත්වය', 'எனது பதிவு நிலை'],
  intro: ['Check the progress of your farmer registration and land verification.', 'ඔබේ ගොවි ලියාපදිංචියේ හා ඉඩම් තහවුරු කිරීමේ ප්‍රගතිය බලන්න.', 'உங்கள் விவசாயி பதிவு மற்றும் நிலச் சரிபார்ப்பு முன்னேற்றத்தைப் பாருங்கள்.'],
  preview: ['PREVIEW ONLY — government service not connected', 'ආදර්ශය පමණි — රාජ්‍ය සේවාව සම්බන්ධ කර නැත', 'மாதிரி மட்டும் — அரச சேவை இணைக்கப்படவில்லை'],
  actual: ['Your local registration summary', 'ඔබේ දේශීය ලියාපදිංචි සාරාංශය', 'உங்கள் சாதனப் பதிவு சுருக்கம்'],
  signIn: ['Create an account or sign in through farmer registration.', 'ගොවි ලියාපදිංචිය හරහා ගිණුමක් සාදන්න හෝ පිවිසෙන්න.', 'விவசாயி பதிவு வழியாக கணக்கை உருவாக்கவும் அல்லது உள்நுழையவும்.'],
  noDraft: ['No local summary saved', 'දේශීය සාරාංශයක් සුරැකී නැත', 'சாதனத்தில் சுருக்கம் சேமிக்கப்படவில்லை'],
  noDraftBody: ['Prepare your field registration and save its summary first.', 'පළමුව කුඹුරේ ලියාපදිංචිය සූදානම් කර සාරාංශය සුරකින්න.', 'முதலில் வயல் பதிவைத் தயாரித்து சுருக்கத்தைச் சேமிக்கவும்.'],
  loading: ['Loading summary…', 'සාරාංශය පූරණය වෙමින්…', 'சுருக்கம் ஏற்றப்படுகிறது…'],
  loadError: ['Could not read the local summary. Try refreshing.', 'දේශීය සාරාංශය කියවිය නොහැක. නැවත උත්සාහ කරන්න.', 'சாதனச் சுருக்கத்தைப் படிக்க முடியவில்லை. மீண்டும் முயலவும்.'],
  draft: ['Prepared — not submitted', 'සූදානම් — යොමු කර නැත', 'தயார் — அனுப்பப்படவில்லை'],
  demoPending: ['Awaiting field inspection — demo only', 'කුඹුරු පරීක්ෂාව බලාපොරොත්තුවෙන් — ආදර්ශය පමණි', 'வயல் பார்வைக்காக காத்திருக்கிறது — மாதிரி மட்டும்'],
  demoRef: ['Local demo reference', 'දේශීය ආදර්ශ යොමු අංකය', 'சாதன மாதிரிக் குறிப்பு'],
  demoSaved: ['Demo request saved', 'ආදර්ශ ඉල්ලීම සුරැකී ඇත', 'மாதிரிக் கோரிக்கை சேமிக்கப்பட்டது'],
  demoPendingBody: ['The local demonstration request is recorded. No application has been sent to a government office. No officer has been notified or scheduled.', 'දේශීය ආදර්ශ ඉල්ලීම සටහන් වී ඇත. රාජ්‍ය කාර්යාලයකට අයදුම්පතක් යොමු කර නැත. නිලධාරියෙකු දැනුවත් කර හෝ හමුවක් සකස් කර නැත.', 'சாதன மாதிரிக் கோரிக்கை பதிவு செய்யப்பட்டது. அரச அலுவலகத்திற்கு விண்ணப்பம் அனுப்பப்படவில்லை. அதிகாரிக்கு அறிவிக்கப்படவோ சந்திப்பு ஏற்பாடு செய்யப்படவோ இல்லை.'],
  demoNext: ['In the live service, the authorized office will review the request and arrange a field visit. The officer must measure and verify the actual acreage.', 'සැබෑ සේවාවේදී බලයලත් කාර්යාලය ඉල්ලීම සමාලෝචනය කර කුඹුර පරීක්ෂා කිරීම සකස් කරයි. නිලධාරියා සැබෑ වපසරිය මැන තහවුරු කළ යුතුය.', 'நேரடி சேவையில் அங்கீகரிக்கப்பட்ட அலுவலகம் கோரிக்கையை ஆய்வு செய்து வயல் பார்வையை ஏற்பாடு செய்யும். அதிகாரி உண்மையான பரப்பை அளந்து சரிபார்க்க வேண்டும்.'],
  visit: ['Officer visit date', 'නිලධාරී හමුවේ දිනය', 'அதிகாரி பார்வை தேதி'],
  noVisit: ['Not scheduled', 'සකස් කර නැත', 'திட்டமிடப்படவில்லை'],
  notSubmitted: ['Your summary is saved on this device only. No officer has received a request or arranged a visit.', 'සාරාංශය මෙම උපාංගයේ පමණක් සුරැකී ඇත. නිලධාරියෙකුට ඉල්ලීමක් ලැබී නැත, හමුවක්ද සකස් කර නැත.', 'சுருக்கம் இந்தச் சாதனத்தில் மட்டுமே உள்ளது. அதிகாரிக்கு கோரிக்கை அனுப்பப்படவில்லை; பார்வையும் ஏற்பாடு செய்யப்படவில்லை.'],
  saved: ['Saved locally', 'දේශීයව සුරැකූ දිනය', 'சாதனத்தில் சேமித்த தேதி'],
  areaSource: ['Estimation method', 'ඇස්තමේන්තු ක්‍රමය', 'மதிப்பீட்டு முறை'],
  mapSource: ['Map boundary', 'සිතියම් මායිම', 'வரைபட எல்லை'],
  gpsSource: ['GPS walking', 'GPS ඇවිදීම', 'GPS நடை'],
  manualSource: ['Manual or previous estimate', 'අතින් හෝ පෙර ඇස්තමේන්තුව', 'கைமுறை அல்லது முந்தைய மதிப்பீடு'],
  estimated: ['Farmer-estimated area', 'ගොවියා ඇස්තමේන්තු කළ වපසරිය', 'விவசாயி மதிப்பிட்ட பரப்பு'],
  verified: ['Officer-verified area', 'නිලධාරියා තහවුරු කළ වපසරිය', 'அதிகாரி சரிபார்த்த பரப்பு'],
  acres: ['acres', 'අක්කර', 'ஏக்கர்'],
  hectares: ['hectares', 'හෙක්ටයාර', 'ஹெக்டேர்'],
  missing: ['Not provided', 'ලබාදී නැත', 'வழங்கப்படவில்லை'],
  unverified: ['Not verified', 'තහවුරු කර නැත', 'சரிபார்க்கப்படவில்லை'],
  start: ['Prepare farmer registration', 'ගොවි ලියාපදිංචිය සූදානම් කරන්න', 'விவசாயி பதிவைத் தயாரிக்கவும்'],
  refresh: ['Refresh local summary', 'දේශීය සාරාංශය නැවත පූරණය කරන්න', 'சாதனச் சுருக்கத்தைப் புதுப்பிக்கவும்'],
  delete: ['Delete local summary / demo request', 'දේශීය සාරාංශය / ආදර්ශ ඉල්ලීම මකන්න', 'சாதனச் சுருக்கம் / மாதிரிக் கோரிக்கையை நீக்கவும்'],
  deleteBody: ['Remove this summary from this device? This does not change any official record.', 'මෙම උපාංගයෙන් සාරාංශය මකන්නද? නිල ලේඛනයකට එය බලපාන්නේ නැත.', 'இந்தச் சுருக்கத்தைச் சாதனத்திலிருந்து நீக்கவா? இது அதிகாரப்பூர்வ பதிவை மாற்றாது.'],
  cancel: ['Cancel', 'අවලංගු කරන්න', 'ரத்துசெய்'],
  expected: ['Official verification steps', 'නිල තහවුරු කිරීමේ පියවර', 'அதிகாரப்பூர்வ சரிபார்ப்பு படிகள்'],
  submit: ['Submit to government office', 'රාජ්‍ය කාර්යාලයට යොමු කිරීම', 'அரச அலுவலகத்தில் சமர்ப்பித்தல்'],
  review: ['Under review', 'සමාලෝචනය වෙමින්', 'ஆய்வில் உள்ளது'],
  inspection: ['Awaiting field inspection', 'කුඹුර පරීක්ෂාව බලාපොරොත්තුවෙන්', 'வயல் பார்வைக்காக காத்திருக்கிறது'],
  measurement: ['Measure and verify cultivated area', 'වගා වපසරිය මැන තහවුරු කිරීම', 'பயிரிடும் பரப்பை அளந்து சரிபார்த்தல்'],
  correction: ['Corrections required', 'නිවැරදි කිරීම් අවශ්‍යයි', 'திருத்தங்கள் தேவை'],
  approved: ['Registration approved', 'ලියාපදිංචිය අනුමතයි', 'பதிவு அங்கீகரிக்கப்பட்டது'],
  notStarted: ['Not started', 'ආරම්භ කර නැත', 'தொடங்கவில்லை'],
  subsidy: ['Fertilizer subsidy', 'පොහොර සහනාධාරය', 'உர மானியம்'],
  locked: ['Official verification required', 'නිල තහවුරු කිරීම අවශ්‍යයි', 'அதிகாரப்பூர்வ சரிபார்ப்பு தேவை'],
  lockedBody: ['Subsidy eligibility and quantities must come from an authorized government service using verified field area and applicable rules.', 'සහනාධාර සුදුසුකම් හා ප්‍රමාණ තහවුරු කළ කුඹුරු වපසරිය සහ අදාළ නීති මත බලයලත් රාජ්‍ය සේවාවකින් ලබාගත යුතුය.', 'மானியத் தகுதியும் அளவும் சரிபார்க்கப்பட்ட வயல் பரப்பையும் பொருந்தும் விதிகளையும் கொண்டு அங்கீகரிக்கப்பட்ட அரச சேவையிலிருந்து பெறப்பட வேண்டும்.'],
  subsidyInfo: ['Open fertilizer subsidy information', 'පොහොර සහනාධාර තොරතුරු බලන්න', 'உர மானியத் தகவலைப் பாருங்கள்'],
  example: ['See example status screens', 'ආදර්ශ තත්ත්ව තිර බලන්න', 'மாதிரி நிலைத் திரைகளைப் பாருங்கள்'],
  exampleWarning: ['FICTIONAL EXAMPLES — not your application. Changing an example cannot approve a field.', 'කල්පිත ආදර්ශ — ඔබේ අයදුම්පත නොවේ. ආදර්ශ වෙනස් කිරීමෙන් කුඹුරක් අනුමත නොවේ.', 'கற்பனை மாதிரிகள் — உங்கள் விண்ணப்பம் அல்ல. மாதிரியை மாற்றுவதால் வயல் அங்கீகரிக்கப்படாது.'],
  reviewBody: ['Example: the office is checking submitted information.', 'උදාහරණය: කාර්යාලය යොමු කළ විස්තර පරීක්ෂා කරයි.', 'உதாரணம்: அலுவலகம் சமர்ப்பித்த விவரங்களை ஆய்வு செய்கிறது.'],
  inspectionBody: ['Example: an officer will contact the farmer to arrange verification.', 'උදාහරණය: නිලධාරියා පරීක්ෂාව සකස් කිරීමට ගොවියා අමතනු ඇත.', 'உதாரணம்: பார்வையை ஏற்பாடு செய்ய அதிகாரி விவசாயியைத் தொடர்புகொள்வார்.'],
  correctionBody: ['Example: the reported acreage differs from the measured area. The farmer must review the information with the officer.', 'උදාහරණය: ලබාදුන් වපසරිය මැනූ වපසරියට වෙනස්ය. නිලධාරියා සමඟ විස්තර පරීක්ෂා කළ යුතුය.', 'உதாரணம்: தெரிவித்த பரப்பு அளவிட்ட பரப்பிலிருந்து வேறுபடுகிறது. அதிகாரியுடன் விவரங்களை மீளாய்வு செய்ய வேண்டும்.'],
  approvedBody: ['Example: an officer approved the measured area. This does not guarantee subsidy eligibility.', 'උදාහරණය: නිලධාරියා මැනූ වපසරිය අනුමත කළේය. සහනාධාර සුදුසුකම් සහතික නොවේ.', 'உதாரணம்: அளவிட்ட பரப்பை அதிகாரி அங்கீகரித்தார். இது மானியத் தகுதியை உறுதிப்படுத்தாது.'],
  sampleEstimated: ['Example estimate', 'ආදර්ශ ඇස්තමේන්තුව', 'மாதிரி மதிப்பீடு'],
  sampleMeasured: ['Example measured area', 'ආදර්ශ මැනූ වපසරිය', 'மாதிரி அளவிட்ட பரப்பு'],
  difference: ['Example difference', 'ආදර්ශ වෙනස', 'மாதிரி வேறுபாடு'],
  closeExamples: ['Hide examples', 'ආදර්ශ සඟවන්න', 'மாதிரிகளை மறைக்கவும்'],
} as const;

const STEPS: readonly { label: Copy; icon: IconName }[] = [
  { label: T.submit, icon: 'document-text-outline' },
  { label: T.review, icon: 'search-outline' },
  { label: T.inspection, icon: 'calendar-outline' },
  { label: T.measurement, icon: 'map-outline' },
  { label: T.approved, icon: 'shield-checkmark-outline' },
];
const EXAMPLES: readonly { id: Sample; label: Copy; detail: Copy; icon: IconName }[] = [
  { id: 'review', label: T.review, detail: T.reviewBody, icon: 'search-outline' },
  { id: 'inspection', label: T.inspection, detail: T.inspectionBody, icon: 'calendar-outline' },
  { id: 'correction', label: T.correction, detail: T.correctionBody, icon: 'alert-circle-outline' },
  { id: 'approved', label: T.approved, detail: T.approvedBody, icon: 'shield-checkmark-outline' },
];

type LoadState = {
  account: string | null;
  kind: 'loading' | 'ready' | 'error';
  record: RegistrationPreview | null;
};

export default function GovernmentRegistrationStatusScreen() {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const { status, user } = useSession();
  const account = status === 'signedIn' && user ? user.id : null;
  const tr = (copy: Copy) => copy[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C), [C]);
  const [state, setState] = useState<LoadState>({ account: null, kind: 'loading', record: null });
  const [refresh, setRefresh] = useState(0);
  const [sample, setSample] = useState<Sample | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deleteBusy = useRef(false);
  const currentAccount = useRef(account);
  currentAccount.current = account;
  const warn = dark ? '#F5C981' : '#855719';
  const warnBg = dark ? '#3E3321' : '#FCF0D8';

  useFocusEffect(useCallback(() => {
    let alive = true;
    setState({ account, kind: account ? 'loading' : 'ready', record: null });
    if (account) {
      void getRegistrationPreview(account).then(record => {
        if (alive) setState({ account, kind: 'ready', record });
      }).catch(() => {
        if (alive) setState({ account, kind: 'error', record: null });
      });
    }
    return () => { alive = false; };
  }, [account, refresh]));

  const actual = state.account === account ? state.record : null;
  const loading = status === 'loading' || (Boolean(account) && (state.account !== account || state.kind === 'loading'));
  const failed = state.account === account && state.kind === 'error';
  const scenario = EXAMPLES.find(item => item.id === sample);
  const measured = sample === 'correction' || sample === 'approved';

  function openService(service: 'registration' | 'fertilizer') {
    router.push({ pathname: '/government-service-details', params: { service } } as Href);
  }

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/government-services' as Href);
  }

  function removeSummary() {
    if (!account || !actual || deleteBusy.current) return;
    const id = account;
    Alert.alert(tr(T.delete), tr(T.deleteBody), [
      { text: tr(T.cancel), style: 'cancel' },
      { text: tr(T.delete), style: 'destructive', onPress: () => {
        if (deleteBusy.current || currentAccount.current !== id) return;
        deleteBusy.current = true;
        setDeleting(true);
        void clearRegistrationPreview(id).then(() => {
          setRefresh(value => value + 1);
        }).catch(() => {
          Alert.alert(tr(T.loadError));
        }).finally(() => {
          deleteBusy.current = false;
          setDeleting(false);
        });
      } },
    ]);
  }

  function action(label: Copy, icon: IconName, onPress: () => void, outline = false, disabled = false) {
    return (
      <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
        style={({ pressed }) => [s.button, outline && s.outline, (pressed || disabled) && { opacity: 0.55 }]}>
        <Ionicons name={icon} size={21} color={outline ? C.primary : C.onHeader} />
        <Text style={[s.buttonText, outline && { color: C.primary }]}>{tr(label)}</Text>
      </Pressable>
    );
  }

  function stat(label: Copy, value: string, color: string) {
    return <View style={s.stat}><Text style={s.caption}>{tr(label)}</Text><Text style={[s.value, { color }]}>{value}</Text></View>;
  }

  const date = actual ? new Date(actual.preparedAt).toLocaleDateString(language === 'si' ? 'si-LK' : language === 'ta' ? 'ta-LK' : 'en-LK') : '';
  const demo = actual?.demoRequest;

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={s.screen}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr(T.back)} onPress={back} style={s.back}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </Pressable>
        <Text style={s.title}>{tr(T.title)}</Text>
        <Ionicons name="shield-outline" size={25} color="#EAC879" />
      </View>
      <ScrollView style={{ flex: 1, backgroundColor: C.background }} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <ImageBackground source={FIELD} resizeMode="cover" style={s.hero}>
          <LinearGradient colors={['rgba(9,43,28,0.92)', 'rgba(19,66,41,0.79)']} style={s.heroInner}>
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={s.heroTitle}>{tr(T.hero)}</Text>
              <Text style={s.heroBody}>{tr(T.intro)}</Text>
            </View>
            <View style={s.heroIcon}><Ionicons name="clipboard-outline" size={35} color="#185733" /></View>
          </LinearGradient>
        </ImageBackground>
        <View style={[s.notice, { backgroundColor: warnBg }]}>
          <Ionicons name="information-circle-outline" size={24} color={warn} />
          <Text style={[s.noticeText, { color: warn }]}>{tr(T.preview)}</Text>
        </View>

        <View style={s.card}>
          <Text style={s.heading}>{tr(T.actual)}</Text>
          {loading ? (
            <View style={s.row}><ActivityIndicator color={C.primary} /><Text style={s.body}>{tr(T.loading)}</Text></View>
          ) : !account ? (
            <>
              <Text style={s.body}>{tr(T.signIn)}</Text>
              {action(T.start, 'person-add-outline', () => openService('registration'))}
            </>
          ) : failed ? (
            <>
              <Text style={s.body}>{tr(T.loadError)}</Text>
              {action(T.refresh, 'refresh-outline', () => setRefresh(n => n + 1), true)}
            </>
          ) : !actual ? (
            <>
              <Text style={s.heading}>{tr(T.noDraft)}</Text>
              <Text style={s.body}>{tr(T.noDraftBody)}</Text>
              {action(T.start, 'document-text-outline', () => openService('registration'))}
              {action(T.refresh, 'refresh-outline', () => setRefresh(n => n + 1), true)}
            </>
          ) : (
            <>
              <View style={[s.notice, { backgroundColor: warnBg }]}>
                <Ionicons name="time-outline" size={23} color={warn} />
                <Text style={[s.noticeText, { color: warn }]}>{tr(demo ? T.demoPending : T.draft)}</Text>
              </View>
              <Text style={s.caption}>{tr(demo ? T.demoSaved : T.saved)}: {date}</Text>
              {demo && (
                <View style={s.exampleResult}>
                  <Text style={s.caption}>{tr(T.demoRef)}</Text>
                  <Text style={s.heading}>{demo.reference}</Text>
                  <Text style={s.caption}>{tr(T.visit)}: {tr(T.noVisit)}</Text>
                </View>
              )}
              <View style={s.stats}>
                {stat(T.estimated, actual.estimatedArea === null ? tr(T.missing) : String(actual.estimatedArea) + ' ' + tr(T[actual.unit]), C.text)}
                {stat(T.verified, tr(T.unverified), warn)}
              </View>
              {actual.estimatedArea !== null && <Text style={s.caption}>{tr(T.areaSource)}: {tr(actual.source === 'map' ? T.mapSource : actual.source === 'gps' ? T.gpsSource : T.manualSource)}</Text>}
              <Text style={s.body}>{tr(demo ? T.demoPendingBody : T.notSubmitted)}</Text>
              {demo ? <Text style={s.body}>{tr(T.demoNext)}</Text> :
                action(T.start, 'create-outline', () => openService('registration'), false, deleting)}
              {action(T.refresh, 'refresh-outline', () => setRefresh(n => n + 1), true, deleting)}
              {action(T.delete, 'trash-outline', removeSummary, true, deleting)}
            </>
          )}
        </View>

        <View style={s.card}>
          <Text style={s.heading}>{tr(T.expected)}</Text>
          {STEPS.map((item, index) => (
            <View key={index} style={s.timelineRow}>
              <View style={s.timelineRail}>
                {index < STEPS.length - 1 && <View style={s.timelineLine} />}
                <View style={s.timelineIcon}><Ionicons name={item.icon} size={21} color={C.textSecondary} /></View>
              </View>
              <View style={{ flex: 1, gap: 4, paddingBottom: 16 }}>
                <Text style={s.stepTitle}>{tr(item.label)}</Text>
                <Text style={s.caption}>{tr(T.notStarted)}</Text>
              </View>
              <Ionicons name="lock-closed-outline" size={17} color={C.textSecondary} />
            </View>
          ))}
        </View>

        <View style={s.card}>
          <View style={s.row}><Ionicons name="lock-closed-outline" size={26} color={warn} /><Text style={[s.heading, { flex: 1 }]}>{tr(T.subsidy)}</Text></View>
          <Text style={[s.stepTitle, { color: warn }]}>{tr(T.locked)}</Text>
          <Text style={s.body}>{tr(T.lockedBody)}</Text>
          {action(T.subsidyInfo, 'information-circle-outline', () => openService('fertilizer'), true)}
        </View>

        <View style={s.card}>
          {!sample ? action(T.example, 'flask-outline', () => setSample('review'), true) : (
            <>
              <Text style={s.heading}>{tr(T.example)}</Text>
              <View style={[s.notice, { backgroundColor: warnBg }]}>
                <Ionicons name="flask-outline" color={warn} size={22} />
                <Text style={[s.noticeText, { color: warn }]}>{tr(T.exampleWarning)}</Text>
              </View>
              {EXAMPLES.map(item => (
                <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ checked: sample === item.id }}
                  style={[s.sampleChoice, sample === item.id && { borderColor: C.primary, backgroundColor: C.primaryLight }]}
                  onPress={() => setSample(item.id)}>
                  <Ionicons name={item.icon} size={22} color={C.primary} />
                  <Text style={[s.stepTitle, { flex: 1 }]}>{tr(item.label)}</Text>
                  <Ionicons name={sample === item.id ? 'radio-button-on' : 'radio-button-off'} color={C.primary} size={20} />
                </Pressable>
              ))}
              {scenario && (
                <View style={s.exampleResult}>
                  <View style={s.row}><Ionicons name={scenario.icon} size={25} color={sample === 'approved' ? C.primary : warn} /><Text style={[s.heading, { flex: 1 }]}>{tr(scenario.label)}</Text></View>
                  <Text style={s.body}>{tr(scenario.detail)}</Text>
                  {measured && (
                    <>
                      <View style={s.stats}>
                        {stat(T.sampleEstimated, '3.00 ' + tr(T.acres), C.text)}
                        {stat(T.sampleMeasured, '2.45 ' + tr(T.acres), C.primary)}
                      </View>
                      <Text style={[s.stepTitle, { color: warn }]}>{tr(T.difference)}: 0.55 {tr(T.acres)}</Text>
                    </>
                  )}
                </View>
              )}
              {action(T.closeExamples, 'chevron-up', () => setSample(null), true)}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = (C: ReturnType<typeof useAppTheme>['colors']) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: GREEN },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 12 },
  back: { width: 44, height: 44, borderRadius: 15, backgroundColor: '#FFFFFF20', alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: '#FFF', fontSize: 20, lineHeight: 28, fontWeight: '800' },
  content: { padding: 16, gap: 14, paddingBottom: 28 },
  hero: { borderRadius: 22, overflow: 'hidden' },
  heroInner: { padding: 20, minHeight: 160, flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroTitle: { color: '#FFF', fontSize: 25, lineHeight: 34, fontWeight: '800' },
  heroBody: { color: '#E3F1E2', fontSize: 14, lineHeight: 21 },
  heroIcon: { width: 68, height: 68, borderRadius: 20, backgroundColor: '#EAC879', alignItems: 'center', justifyContent: 'center' },
  card: { borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, borderRadius: 20, padding: 16, gap: 12 },
  heading: { color: C.text, fontSize: 18, lineHeight: 26, fontWeight: '800' },
  body: { color: C.textSecondary, fontSize: 14, lineHeight: 22 },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', padding: 13, gap: 10, borderRadius: 14 },
  noticeText: { flex: 1, fontWeight: '700', fontSize: 13, lineHeight: 20 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, borderRadius: 13, backgroundColor: C.background, padding: 12, gap: 7 },
  value: { fontSize: 17, fontWeight: '800', lineHeight: 25 },
  button: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, backgroundColor: C.header, borderRadius: 13, padding: 12 },
  outline: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  buttonText: { color: C.onHeader, flexShrink: 1, textAlign: 'center', fontWeight: '700', fontSize: 14, lineHeight: 21 },
  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  timelineRail: { width: 42, alignSelf: 'stretch', alignItems: 'center' },
  timelineIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center', borderColor: C.border, borderWidth: 1 },
  timelineLine: { position: 'absolute', width: 2, backgroundColor: C.border, top: 42, bottom: -12 },
  stepTitle: { color: C.text, fontSize: 14, lineHeight: 22, fontWeight: '700' },
  sampleChoice: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: C.border },
  exampleResult: { backgroundColor: C.background, padding: 13, borderRadius: 14, gap: 12 },
});
