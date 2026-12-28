import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert, BackHandler, ImageBackground, Linking,
  Modal, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';

const BANNER = require('../assets/paddy-field.jpg');
const GREEN = '#103D2B';
const LINKS = {
  centres: 'https://www.dad.gov.lk/en/service-centres/map',
  department: 'https://www.dad.gov.lk/en',
  notice: 'https://www.cabinetoffice.gov.lk/cab/index.php?Itemid=49&dID=14251&id=16&lang=en&option=com_content&view=article',
  phone: 'tel:0112694231',
} as const;

type Copy = readonly [string, string, string];
type IconName = keyof typeof Ionicons.glyphMap;
type Step = 1 | 2 | 3 | 4;
type Season = 'maha' | 'yala';
type Reason = 'area' | 'ownership' | 'missing';

const T = {
  title: ['Fertilizer subsidy', 'පොහොර සහනාධාර', 'உர மானியம்'],
  back: ['Back', 'ආපසු', 'பின்'],
  close: ['Close', 'වසන්න', 'மூடு'],
  demo: ['DEMONSTRATION ONLY', 'ආදර්ශයක් පමණි', 'மாதிரி மட்டும்'],
  demoBody: ['These are fictional records for testing. No government database is connected and no personal information is verified.', 'මේවා පරීක්ෂණ සඳහා ආදර්ශ ලේඛන වේ. රාජ්‍ය දත්ත පද්ධතියක් සම්බන්ධ කර නැති අතර පුද්ගලික තොරතුරු තහවුරු කර නොමැත.', 'இவை சோதனைக்கான கற்பனைப் பதிவுகள். அரச தரவுத்தளம் இணைக்கப்படவில்லை; தனிப்பட்ட தகவல்கள் சரிபார்க்கப்படவில்லை.'],
  steps: [
    ['Verify', 'තහවුරු කිරීම', 'சரிபார்ப்பு'],
    ['Land', 'ඉඩම', 'நிலம்'],
    ['Review', 'සමාලෝචනය', 'மீளாய்வு'],
    ['Status', 'තත්ත්වය', 'நிலை'],
  ],
  hero: ['Access fertilizer assistance securely', 'ආරක්ෂිතව පොහොර සහනාධාර ලබාගැනීම', 'பாதுகாப்பாக உர மானியத்தை அணுகுங்கள்'],
  intro: ['Select a registered field and review your details before a government application can be made.', 'රාජ්‍ය අයදුම්පතක් යොමු කිරීමට පෙර ලියාපදිංචි කුඹුරක් තෝරා විස්තර පරීක්ෂා කරන්න.', 'அரச விண்ணப்பத்திற்கு முன் பதிவு செய்யப்பட்ட வயலைத் தேர்ந்தெடுத்து விவரங்களைச் சரிபார்க்கவும்.'],
  verify: ['Farmer registration verification', 'ගොවි ලියාපදිංචිය තහවුරු කිරීම', 'விவசாயி பதிவைச் சரிபார்த்தல்'],
  notConnected: ['Government verification is not connected yet.', 'රාජ්‍ය තහවුරු කිරීම තවම සම්බන්ධ කර නැත.', 'அரச சரிபார்ப்பு இன்னும் இணைக்கப்படவில்லை.'],
  verifyReal: ['Verify government registration', 'රාජ්‍ය ලියාපදිංචිය තහවුරු කරන්න', 'அரச பதிவைச் சரிபார்க்கவும்'],
  useSample: ['Explore sample records', 'ආදර්ශ ලේඛන බලන්න', 'மாதிரி பதிவுகளைப் பாருங்கள்'],
  newFarmer: ['New farmer? Request registration', 'නව ගොවියෙක්ද? ලියාපදිංචිය ඉල්ලන්න', 'புதிய விவசாயியா? பதிவைக் கோருங்கள்'],
  newFarmerBody: ['If your land is not in the official register, prepare a registration request and field inspection details first.', 'ඔබේ ඉඩම නිල ලේඛනයේ නැත්නම් මුලින් ලියාපදිංචි ඉල්ලීම හා කෙත්බිම් පරීක්ෂණ විස්තර සූදානම් කරන්න.', 'உங்கள் நிலம் அதிகாரப்பூர்வ பதிவில் இல்லையெனில் முதலில் பதிவுக் கோரிக்கை மற்றும் வயல் பார்வை விவரங்களைத் தயாரிக்கவும்.'],
  sampleRegistration: ['Sample farmer registration', 'ආදර්ශ ගොවි ලියාපදිංචිය', 'மாதிரி விவசாயி பதிவு'],
  sampleLoaded: ['Sample record loaded — not verified', 'ආදර්ශ ලේඛනය පූරණය විය — තහවුරු කර නැත', 'மாதிரி பதிவு ஏற்றப்பட்டது — சரிபார்க்கப்படவில்லை'],
  chooseField: ['Select a registered field', 'ලියාපදිංචි කුඹුර තෝරන්න', 'பதிவு செய்யப்பட்ட வயலைத் தேர்ந்தெடுக்கவும்'],
  fieldA: ['Sample field A', 'ආදර්ශ කුඹුර A', 'மாதிரி வயல் A'],
  fieldB: ['Sample field B', 'ආදර්ශ කුඹුර B', 'மாதிரி வயல் B'],
  districtA: ['Anuradhapura', 'අනුරාධපුර', 'அனுராதபுரம்'],
  districtB: ['Polonnaruwa', 'පොළොන්නරුව', 'பொலன்னறுவை'],
  district: ['District', 'දිස්ත්‍රික්කය', 'மாவட்டம்'],
  parcel: ['Land parcel', 'ඉඩම් කොටස', 'நிலத் துண்டு'],
  area: ['Area in sample register', 'ආදර්ශ ලේඛනයේ වපසරිය', 'மாதிரி பதிவின் நிலப்பரப்பு'],
  ha: ['ha', 'හෙක්ටයාර', 'ஹெக்டேர்'],
  locked: ['Read only — cannot be edited', 'කියවීමට පමණි — වෙනස් කළ නොහැක', 'படிக்க மட்டும் — மாற்ற முடியாது'],
  season: ['Cultivation season', 'වගා කන්නය', 'பயிர்ச்செய்கைப் பருவம்'],
  maha: ['Maha', 'මහ', 'மகா'],
  yala: ['Yala', 'යල', 'யால'],
  year: ['Season starting year', 'කන්නය ආරම්භ වන වසර', 'பருவம் தொடங்கும் ஆண்டு'],
  yearDown: ['Previous year', 'පෙර වසර', 'முந்தைய ஆண்டு'],
  yearUp: ['Next year', 'ඊළඟ වසර', 'அடுத்த ஆண்டு'],
  next: ['Continue', 'ඉදිරියට', 'தொடர்க'],
  edit: ['Change field or season', 'කුඹුර හෝ කන්නය වෙනස් කරන්න', 'வயல் அல்லது பருவத்தை மாற்றவும்'],
  summary: ['Review selected details', 'තෝරාගත් විස්තර බලන්න', 'தேர்ந்தெடுத்த விவரங்களை மீளாய்வு செய்யவும்'],
  check: ['Sample duplicate check', 'ආදර්ශ ද්විත්ව අයදුම් පරීක්ෂාව', 'மாதிரி இரட்டை விண்ணப்பச் சரிபார்ப்பு'],
  duplicate: ['Matching sample application found', 'ගැළපෙන ආදර්ශ අයදුම්පතක් හමු විය', 'பொருந்தும் மாதிரி விண்ணப்பம் கிடைத்தது'],
  duplicateHelp: ['This example field and season already have a sample application. A real system would refer it for review, not automatically approve another claim.', 'මෙම ආදර්ශ කුඹුර සහ කන්නයට ආදර්ශ අයදුම්පතක් දැනටමත් තිබේ. සැබෑ පද්ධතියක ඊළඟ ඉල්ලීම සමාලෝචනයට යොමු කරනු ඇත.', 'இந்த மாதிரி வயல் மற்றும் பருவத்திற்கு ஏற்கனவே மாதிரி விண்ணப்பம் உள்ளது. உண்மை அமைப்பு மற்றொரு கோரிக்கையை ஆய்வுக்கு அனுப்பும்; தானாக ஒப்புதல் அளிக்காது.'],
  noMatch: ['No matching sample application', 'ගැළපෙන ආදර්ශ අයදුම්පතක් නැත', 'பொருந்தும் மாதிரி விண்ணப்பம் இல்லை'],
  noMatchHelp: ['This tests sample records only. It does not establish real eligibility or prove there is no previous claim.', 'පරීක්ෂා කරන්නේ ආදර්ශ ලේඛන පමණි. සැබෑ සුදුසුකම් හෝ පෙර ඉල්ලීම් නොමැති බව මෙයින් තහවුරු නොවේ.', 'இது மாதிரி பதிவுகளை மட்டுமே சோதிக்கிறது. உண்மையான தகுதி அல்லது முந்தைய கோரிக்கை இல்லை என்பதை உறுதிப்படுத்தாது.'],
  eligibility: ['Eligibility not verified', 'සුදුසුකම් තහවුරු කර නැත', 'தகுதி சரிபார்க்கப்படவில்லை'],
  eligibilityHelp: ['The authorized government system must verify ownership or cultivation rights, recorded area and subsidy rules.', 'අවසර ලත් රාජ්‍ය පද්ධතියෙන් අයිතිය හෝ වගා අයිතිය, වපසරිය සහ සහනාධාර නීති තහවුරු කළ යුතුය.', 'அங்கீகரிக்கப்பட்ட அரச அமைப்பு உரிமை அல்லது பயிரிடும் உரிமை, நிலப்பரப்பு மற்றும் மானிய விதிகளைச் சரிபார்க்க வேண்டும்.'],
  correction: ['Request a record correction', 'ලේඛන නිවැරදි කිරීමට ඉල්ලන්න', 'பதிவுத் திருத்தம் கோருங்கள்'],
  correctionBody: ['Choose what is incorrect. This creates only a local demonstration draft; nothing is sent to an officer.', 'වැරදි කරුණ තෝරන්න. මෙය දේශීය ආදර්ශ කෙටුම්පතක් පමණි; නිලධාරියෙකු වෙත කිසිවක් යොමු නොවේ.', 'தவறான விவரத்தைத் தேர்ந்தெடுங்கள். இது உள்ளூர் மாதிரி வரைவு மட்டுமே; அதிகாரிக்கு எதுவும் அனுப்பப்படாது.'],
  areaReason: ['Recorded area is wrong', 'ලේඛනගත වපසරිය වැරදියි', 'பதிவு செய்யப்பட்ட பரப்பளவு தவறு'],
  ownershipReason: ['Ownership or cultivation rights differ', 'අයිතිය හෝ වගා අයිතිය වෙනස්', 'உரிமை அல்லது பயிரிடும் உரிமை வேறுபடுகிறது'],
  missingReason: ['My field is missing', 'මගේ කුඹුර ලේඛනයේ නැත', 'என் வயல் பதிவில் இல்லை'],
  saveDraft: ['Keep sample correction draft', 'ආදර්ශ නිවැරදි කිරීම තබාගන්න', 'மாதிரி திருத்த வரைவை வைத்துக்கொள்ளவும்'],
  draft: ['Sample correction draft only — not sent', 'ආදර්ශ නිවැරදි කිරීම පමණි — යොමු කර නැත', 'மாதிரி திருத்த வரைவு மட்டும் — அனுப்பப்படவில்லை'],
  submit: ['Submit application (unavailable)', 'අයදුම්පත යොමු කිරීම (ලබාගත නොහැක)', 'விண்ணப்பத்தை அனுப்புதல் (இயலாது)'],
  noSubmit: ['No real application, correction request or payment has been created.', 'සැබෑ අයදුම්පතක්, නිවැරදි කිරීමේ ඉල්ලීමක් හෝ ගෙවීමක් සිදු කර නැත.', 'உண்மையான விண்ணப்பம், திருத்தக் கோரிக்கை அல்லது கொடுப்பனவு உருவாக்கப்படவில்லை.'],
  viewStatus: ['View sample application status', 'ආදර්ශ අයදුම් තත්ත්වය බලන්න', 'மாதிரி விண்ணப்ப நிலையைக் காண்க'],
  tracking: ['Sample status tracking', 'ආදර්ශ තත්ත්වය බලන්න', 'மாதிரி நிலை கண்காணிப்பு'],
  submitted: ['Submitted (example)', 'යොමු කළා (ආදර්ශය)', 'சமர்ப்பிக்கப்பட்டது (மாதிரி)'],
  reviewing: ['Officer review (example)', 'නිලධාරී සමාලෝචනය (ආදර්ශය)', 'அதிகாரி ஆய்வு (மாதிரி)'],
  decision: ['Decision pending (example)', 'තීරණය බලාපොරොත්තුවෙන් (ආදර්ශය)', 'முடிவு நிலுவையில் (மாதிரி)'],
  distribution: ['Distribution not recorded (example)', 'බෙදාහැරීම සටහන් කර නැත (ආදර්ශය)', 'விநியோகம் பதிவு ஆகவில்லை (மாதிரி)'],
  done: ['Done', 'අවසන්', 'முடிந்தது'],
  readNotice: ['Read official announcement', 'නිල නිවේදනය කියවන්න', 'அதிகாரப்பூர்வ அறிவிப்பைப் படிக்கவும்'],
  findCentre: ['Find Agrarian Service Centre', 'ගොවිජන සේවා මධ්‍යස්ථානය සොයන්න', 'கமநல சேவை நிலையத்தைக் கண்டறியவும்'],
  call: ['Call Agrarian Development', 'ගොවිජන සංවර්ධන දෙපාර්තමේන්තුව අමතන්න', 'கமநல அபிவிருத்தித் திணைக்களத்தை அழைக்கவும்'],
  error: ['Unable to open the link or phone dialler.', 'සබැඳිය හෝ දුරකථන ඇමතුම් තිරය විවෘත කළ නොහැක.', 'இணைப்பை அல்லது தொலைபேசி அழைப்புத் திரையைத் திறக்க முடியவில்லை.'],
} as const;

// Fictional, read-only demo records. Never use these to verify a real claim.
const SAMPLE_YEAR = 2026;
const SAMPLE_FIELDS = [
  { id: 'DEMO-P01', label: T.fieldA, district: T.districtA, areaHa: 1.2 },
  { id: 'DEMO-P02', label: T.fieldB, district: T.districtB, areaHa: 0.8 },
] as const;
const SAMPLE_APPLICATION = {
  id: 'DEMO-APP-002', fieldId: 'DEMO-P02', season: 'maha', year: SAMPLE_YEAR,
} as const;
const REASONS: readonly { id: Reason; label: Copy }[] = [
  { id: 'area', label: T.areaReason },
  { id: 'ownership', label: T.ownershipReason },
  { id: 'missing', label: T.missingReason },
];

export default function FertilizerSubsidyScreen() {
  const { language } = useTranslation();
  const { colors: C, dark } = useAppTheme();
  const tr = (v: Copy) => v[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C), [C]);
  const [step, setStep] = useState<Step>(1);
  const [fieldId, setFieldId] = useState<string | null>(null);
  const [season, setSeason] = useState<Season>('maha');
  const [year, setYear] = useState(SAMPLE_YEAR);
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [correctionTarget, setCorrectionTarget] = useState<string | null>(null);
  const [reason, setReason] = useState<Reason | null>(null);
  const [drafts, setDrafts] = useState<Partial<Record<string, Reason>>>({});
  const field = SAMPLE_FIELDS.find(f => f.id === fieldId);
  const duplicate = Boolean(field && field.id === SAMPLE_APPLICATION.fieldId && season === SAMPLE_APPLICATION.season && year === SAMPLE_APPLICATION.year);
  const correctionDraft = fieldId ? drafts[fieldId] : undefined;
  const warning = dark ? '#F5C981' : '#855719';
  const warningBg = dark ? '#3E3321' : '#FCF0D8';

  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/government-services' as Href);
  }, []);
  const back = useCallback(() => {
    if (correctionOpen) setCorrectionOpen(false);
    else if (step === 4) setStep(3);
    else if (step === 3) setStep(2);
    else if (step === 2) setStep(1);
    else leave();
  }, [correctionOpen, step, leave]);

  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => sub.remove();
  }, [back]));

  async function openLink(url: string) {
    try { await Linking.openURL(url); }
    catch { Alert.alert(tr(T.error)); }
  }

  function action(icon: IconName, label: Copy, onPress: () => void, outline = false, disabled = false) {
    return (
      <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
        style={({ pressed }) => [s.action, outline && s.outline, disabled && { opacity: 0.45 }, pressed && { opacity: 0.75 }]}>
        <Ionicons name={icon} size={21} color={outline ? C.primary : C.onHeader} />
        <Text style={[s.actionText, outline && { color: C.primary }]}>{tr(label)}</Text>
      </Pressable>
    );
  }

  function choice(label: Copy, active: boolean, onPress: () => void, icon?: IconName) {
    return (
      <Pressable accessibilityRole="radio" accessibilityState={{ checked: active }} onPress={onPress} style={[s.choice, active && s.choiceActive]}>
        {icon && <Ionicons name={icon} size={22} color={C.primary} />}
        <Text style={[s.choiceText, active && { color: C.primary }]}>{tr(label)}</Text>
        <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={active ? C.primary : C.textSecondary} />
      </Pressable>
    );
  }

  function summaryRow(label: Copy, value: string) {
    return <View style={s.summaryRow}><Text style={s.caption}>{tr(label)}</Text><Text style={s.summaryValue}>{value}</Text></View>;
  }

  function note(title: Copy, body: Copy, icon: IconName = 'information-circle-outline') {
    return (
      <View style={[s.notice, { backgroundColor: warningBg }]}>
        <Ionicons name={icon} size={23} color={warning} />
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={[s.heading, { color: warning }]}>{tr(title)}</Text>
          <Text style={s.body}>{tr(body)}</Text>
        </View>
      </View>
    );
  }

  function openCorrection(target: string | null = fieldId) {
    if (!target) return;
    setCorrectionTarget(target);
    setReason(drafts[target] ?? (target === 'DEMO-MISSING' ? 'missing' : null));
    setCorrectionOpen(true);
  }

  function saveCorrection() {
    if (!reason || !correctionTarget) return;
    setDrafts(prev => ({ ...prev, [correctionTarget]: reason }));
    setCorrectionOpen(false);
  }

  const yearLabel = season === 'maha' ? year + '/' + String(year + 1).slice(-2) : String(year);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.screen}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr(T.back)} onPress={back} style={s.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <Text style={s.headerTitle}>{tr(T.title)}</Text>
        <Ionicons name="shield-checkmark-outline" size={25} color="#EAC879" />
      </View>

      <View style={{ flex: 1, backgroundColor: C.background }}>
        <View style={s.progress}>
          {T.steps.map((label, i) => {
            const n = i + 1;
            return (
              <View key={n} style={s.progressItem}>
                {n < T.steps.length && <View style={s.progressLine} />}
                <View style={[s.stepCircle, n <= step && s.stepActive]}>
                  {n < step ? <Ionicons name="checkmark" size={17} color={C.onHeader} /> :
                    <Text style={[s.stepNumber, n === step && { color: C.onHeader }]}>{n}</Text>}
                </View>
                <Text style={[s.stepLabel, n === step && { color: C.primary }]}>{tr(label)}</Text>
              </View>
            );
          })}
        </View>

        <View style={[s.demoStrip, { backgroundColor: warningBg }]}>
          <Ionicons name="flask-outline" size={19} color={warning} />
          <Text style={[s.demoLabel, { color: warning }]}>{tr(T.demo)}</Text>
        </View>

        <ScrollView key={step} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
          {step === 1 && (
            <>
              <ImageBackground source={BANNER} resizeMode="cover" style={s.banner}>
                <LinearGradient colors={['rgba(10,49,32,0.93)', 'rgba(17,66,39,0.74)']} style={s.bannerInner}>
                  <View style={{ flex: 1, gap: 7 }}>
                    <Text style={s.bannerTitle}>{tr(T.hero)}</Text>
                    <Text style={s.bannerBody}>{tr(T.intro)}</Text>
                  </View>
                  <View style={s.bannerIcon}><Ionicons name="shield-checkmark" size={38} color="#215B3C" /></View>
                </LinearGradient>
              </ImageBackground>
              <View style={s.card}>
                <View style={s.titleRow}><Ionicons name="id-card-outline" color={C.primary} size={26} /><Text style={s.heading}>{tr(T.verify)}</Text></View>
                <Text style={s.body}>{tr(T.notConnected)}</Text>
                {action('lock-closed-outline', T.verifyReal, () => undefined, true, true)}
              </View>
              <View style={s.card}>
                <View style={s.titleRow}><Ionicons name="person-add-outline" size={25} color={C.primary} /><Text style={s.heading}>{tr(T.newFarmer)}</Text></View>
                <Text style={s.body}>{tr(T.newFarmerBody)}</Text>
                {action('person-add-outline', T.newFarmer, () => router.push({
                  pathname: '/government-service-details',
                  params: { service: 'registration' },
                } as Href), true)}
              </View>
              {note(T.demo, T.demoBody, 'flask-outline')}
              {action('location-outline', T.findCentre, () => void openLink(LINKS.centres), true)}
            </>
          )}

          {step === 2 && (
            <>
              <View style={s.card}>
                <View style={s.titleRow}><Ionicons name="id-card-outline" size={26} color={C.primary} /><Text style={s.heading}>{tr(T.sampleRegistration)}</Text></View>
                <Text style={s.summaryValue}>DEMO-FARMER-001</Text>
                <Text style={s.caption}>{tr(T.sampleLoaded)}</Text>
              </View>
              <Text style={s.heading}>{tr(T.chooseField)}</Text>
              {SAMPLE_FIELDS.map(item => {
                const active = fieldId === item.id;
                return (
                  <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ checked: active }}
                    onPress={() => setFieldId(item.id)} style={[s.fieldCard, active && s.choiceActive]}>
                    <ImageBackground source={BANNER} resizeMode="cover" style={s.fieldPhoto}>
                      <View style={s.photoShade}><Ionicons name="location" size={27} color="#F7DB96" /></View>
                    </ImageBackground>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={s.heading}>{tr(item.label)}</Text>
                      <Text style={s.caption}>{item.id} · {tr(item.district)}</Text>
                      <Text style={s.fieldArea}>{item.areaHa.toFixed(1)} {tr(T.ha)}</Text>
                    </View>
                    <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={23} color={active ? C.primary : C.textSecondary} />
                  </Pressable>
                );
              })}
              {action('help-circle-outline', T.missingReason, () => openCorrection('DEMO-MISSING'), true)}
              {!!drafts['DEMO-MISSING'] && <Text style={[s.caption, { color: warning }]}>{tr(T.draft)}</Text>}
              {field && (
                <View style={s.card}>
                  <View style={s.titleRow}><Ionicons name="lock-closed-outline" size={21} color={C.primary} /><Text style={s.heading}>{tr(T.area)}</Text></View>
                  <Text style={s.bigArea}>{field.areaHa.toFixed(1)} {tr(T.ha)}</Text>
                  <Text style={s.caption}>{tr(T.locked)}</Text>
                  {action('create-outline', T.correction, () => openCorrection(), true)}
                  {!!correctionDraft && <Text style={[s.caption, { color: warning }]}>{tr(T.draft)}</Text>}
                </View>
              )}
              <View style={s.card}>
                <Text style={s.heading}>{tr(T.season)}</Text>
                <View style={s.choiceRow}>
                  {choice(T.maha, season === 'maha', () => setSeason('maha'), 'rainy-outline')}
                  {choice(T.yala, season === 'yala', () => setSeason('yala'), 'sunny-outline')}
                </View>
                <Text style={s.label}>{tr(T.year)}</Text>
                <View style={s.yearRow}>
                  <Pressable accessibilityRole="button" accessibilityLabel={tr(T.yearDown)} disabled={year <= SAMPLE_YEAR - 1} onPress={() => setYear(y => y - 1)} style={s.yearButton}><Ionicons name="remove" size={24} color={C.primary} /></Pressable>
                  <Text style={s.yearText}>{yearLabel}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={tr(T.yearUp)} disabled={year >= SAMPLE_YEAR + 1} onPress={() => setYear(y => y + 1)} style={s.yearButton}><Ionicons name="add" size={24} color={C.primary} /></Pressable>
                </View>
              </View>
            </>
          )}

          {step === 3 && field && (
            <>
              <View style={s.card}>
                <View style={s.titleRow}><Ionicons name="clipboard-outline" size={26} color={C.primary} /><Text style={s.heading}>{tr(T.summary)}</Text></View>
                {summaryRow(T.parcel, tr(field.label) + ' · ' + field.id)}
                {summaryRow(T.district, tr(field.district))}
                {summaryRow(T.area, field.areaHa.toFixed(1) + ' ' + tr(T.ha))}
                {summaryRow(T.season, tr(T[season]) + ' ' + yearLabel)}
                {action('create-outline', T.edit, () => setStep(2), true)}
              </View>
              <Text style={s.heading}>{tr(T.check)}</Text>
              {note(duplicate ? T.duplicate : T.noMatch, duplicate ? T.duplicateHelp : T.noMatchHelp, duplicate ? 'alert-circle-outline' : 'search-outline')}
              {correctionDraft && note(T.draft, T.correctionBody)}
              {note(T.eligibility, T.eligibilityHelp, 'shield-outline')}
              {action('lock-closed-outline', T.submit, () => undefined, false, true)}
              <Text style={s.caption}>{tr(T.noSubmit)}</Text>
              {action('document-text-outline', T.readNotice, () => void openLink(LINKS.notice), true)}
            </>
          )}

          {step === 4 && (
            <>
              <View style={s.card}>
                <View style={s.titleRow}><Ionicons name="time-outline" size={27} color={C.primary} /><Text style={s.heading}>{tr(T.tracking)}</Text></View>
                <Text style={s.summaryValue}>{SAMPLE_APPLICATION.id}</Text>
                <Text style={s.caption}>{tr(T.fieldB)} · {tr(T.maha)} {SAMPLE_YEAR}/{String(SAMPLE_YEAR + 1).slice(-2)}</Text>
                {[T.submitted, T.reviewing, T.decision, T.distribution].map((label, i) => (
                  <View key={i} style={s.timelineRow}>
                    <View style={[s.timelineIcon, { backgroundColor: i === 0 ? C.primaryLight : C.background }]}>
                      <Ionicons name={i === 0 ? 'checkmark' : i === 1 ? 'time-outline' : 'ellipse-outline'} color={i <= 1 ? C.primary : C.textSecondary} size={20} />
                    </View>
                    <Text style={s.checkText}>{tr(label)}</Text>
                  </View>
                ))}
              </View>
              {note(T.demo, T.noSubmit)}
              {action('location-outline', T.findCentre, () => void openLink(LINKS.centres))}
              {action('call-outline', T.call, () => void openLink(LINKS.phone), true)}
            </>
          )}
        </ScrollView>

        <SafeAreaView edges={['bottom']} style={s.footer}>
          {step === 1 && action('arrow-forward', T.useSample, () => setStep(2))}
          {step === 2 && action('arrow-forward', T.next, () => setStep(3), false, !field)}
          {step === 3 && action('time-outline', T.viewStatus, () => setStep(4))}
          {step === 4 && action('checkmark-circle-outline', T.done, leave)}
        </SafeAreaView>
      </View>

      <Modal visible={correctionOpen} animationType="slide" onRequestClose={() => setCorrectionOpen(false)}>
        <SafeAreaView style={s.modalScreen}>
          {correctionOpen && <StatusBar style={dark ? 'light' : 'dark'} />}
          <View style={s.modalHeader}>
            <Text style={s.heading}>{tr(T.correction)}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={tr(T.close)} onPress={() => setCorrectionOpen(false)} style={s.yearButton}>
              <Ionicons name="close" size={24} color={C.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 12, paddingVertical: 12 }}>
            {note(T.demo, T.correctionBody)}
            {REASONS.filter(item => correctionTarget === 'DEMO-MISSING' ? item.id === 'missing' : item.id !== 'missing').map(item => <View key={item.id}>{choice(item.label, reason === item.id, () => setReason(item.id))}</View>)}
            {action('save-outline', T.saveDraft, saveCorrection, false, !reason || !correctionTarget)}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = (C: ReturnType<typeof useAppTheme>['colors']) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: GREEN },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#FFFFFF20' },
  headerTitle: { color: '#FFFFFF', flex: 1, fontSize: 20, fontWeight: '800', lineHeight: 27 },
  progress: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 16, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border },
  progressItem: { flex: 1, alignItems: 'center', gap: 6 },
  progressLine: { position: 'absolute', top: 15, left: '50%', right: '-50%', height: 1, backgroundColor: C.border },
  stepCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.background, borderColor: C.border, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepActive: { backgroundColor: C.header, borderColor: C.header },
  stepNumber: { color: C.text, fontWeight: '800' },
  stepLabel: { fontSize: 11, lineHeight: 16, textAlign: 'center', color: C.textSecondary, fontWeight: '700', paddingHorizontal: 4 },
  content: { padding: 15, gap: 14, paddingBottom: 22 },
  banner: { borderRadius: 20, overflow: 'hidden', backgroundColor: GREEN },
  bannerInner: { padding: 17, minHeight: 148, flexDirection: 'row', gap: 13, alignItems: 'center' },
  bannerTitle: { color: '#FFFFFF', fontSize: 22, lineHeight: 29, fontWeight: '900' },
  bannerBody: { color: '#E1EEE2', fontSize: 13, lineHeight: 21 },
  bannerIcon: { width: 68, height: 68, borderRadius: 22, backgroundColor: '#EAC879', alignItems: 'center', justifyContent: 'center' },
  card: { gap: 12, backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 18, padding: 15 },
  heading: { color: C.text, fontSize: 17, lineHeight: 24, fontWeight: '800', flexShrink: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  label: { color: C.textSecondary, fontSize: 13, fontWeight: '600' },
  body: { color: C.textSecondary, fontSize: 14, lineHeight: 22 },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 19 },
  error: { color: C.error, fontSize: 12, lineHeight: 18 },
  choiceRow: { flexDirection: 'row', gap: 9 },
  choice: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: C.border, backgroundColor: C.background, borderRadius: 13, minHeight: 52, padding: 11 },
  choiceActive: { backgroundColor: C.primaryLight, borderColor: C.primary },
  choiceText: { color: C.text, flex: 1, fontWeight: '700', fontSize: 14, lineHeight: 20 },
  yearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  yearButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' },
  yearText: { color: C.text, fontWeight: '800', fontSize: 19 },
  input: { borderRadius: 13, borderWidth: 1, borderColor: C.border, backgroundColor: C.background, color: C.text, paddingHorizontal: 13, minHeight: 52, fontSize: 16 },
  fieldButton: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.border, borderRadius: 13, padding: 12, backgroundColor: C.background },
  demoStrip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 9, gap: 7 },
  demoLabel: { fontSize: 12, fontWeight: '800', textAlign: 'center', flexShrink: 1 },
  fieldCard: { flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 17, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, padding: 11 },
  fieldPhoto: { width: 70, height: 76, borderRadius: 13, overflow: 'hidden', backgroundColor: GREEN },
  photoShade: { flex: 1, backgroundColor: 'rgba(8,49,32,0.28)', alignItems: 'center', justifyContent: 'center' },
  fieldArea: { color: C.primary, fontWeight: '800', fontSize: 18 },
  bigArea: { color: C.primary, fontSize: 31, fontWeight: '900' },
  timelineRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  timelineIcon: { width: 39, height: 39, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },
  fieldText: { flex: 1, fontSize: 15, color: C.text, lineHeight: 22 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 55, padding: 11, borderWidth: 1, borderColor: C.border, borderRadius: 13 },
  checkText: { flex: 1, fontSize: 14, color: C.text, lineHeight: 21 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14, borderRadius: 14, backgroundColor: C.primaryLight },
  noticeText: { flex: 1, color: C.text, fontSize: 14, lineHeight: 22 },
  summaryRow: { borderBottomWidth: 1, borderBottomColor: C.border, paddingVertical: 8, gap: 4 },
  summaryValue: { color: C.text, fontSize: 16, fontWeight: '700', lineHeight: 23 },
  action: { minHeight: 52, borderRadius: 14, backgroundColor: C.header, borderWidth: 1, borderColor: C.header, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'center' },
  outline: { backgroundColor: C.surface, borderColor: C.border },
  actionText: { flexShrink: 1, color: C.onHeader, fontSize: 14, lineHeight: 22, fontWeight: '800', textAlign: 'center' },
  footer: { padding: 13, backgroundColor: C.surface, borderTopColor: C.border, borderTopWidth: 1 },
  modalScreen: { flex: 1, backgroundColor: C.background, padding: 16 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingBottom: 12 },
});