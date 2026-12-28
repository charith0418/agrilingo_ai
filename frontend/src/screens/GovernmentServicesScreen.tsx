import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef } from 'react';
import {
  AccessibilityInfo, Alert, Animated, Easing, ImageBackground,
  Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { appConfig } from '@/constants/config';
import AgriculturalOfficerDashboardScreen from '@/screens/AgriculturalOfficerDashboardScreen';
import { useAppTheme } from '@/context/ThemeContext';
import FertilizerSubsidyScreen from '@/screens/FertilizerSubsidyScreen';
import GovernmentFarmerRegistrationScreen from '@/screens/GovernmentFarmerRegistrationScreen';
import GovernmentRegistrationStatusScreen from '@/screens/GovernmentRegistrationStatusScreen';
import { useTranslation } from '@/context/LanguageContext';

const FIELD = require('../assets/paddy-field.jpg');

type Copy = readonly [string, string, string];
type IconName = keyof typeof Ionicons.glyphMap;

// Official public sources checked on 25 December 2026.
// Do not treat the Cabinet briefing as proof of individual eligibility.
const LINKS = {
  department: 'https://www.dad.gov.lk/en',
  centres: 'https://www.dad.gov.lk/en/service-centres/map',
  subsidyNotice:
    'https://www.cabinetoffice.gov.lk/cab/index.php?Itemid=49&dID=14251&id=16&lang=en&option=com_content&view=article',
  seeds: 'https://doa.gov.lk/spmdc-home/',
  insurance: 'https://www.aib.gov.lk/',
  irrigation: 'https://www.irrigation.gov.lk/web/index.php?Itemid=111&id=1&lang=en&option=com_contact&view=contact',
  training: 'https://doa.gov.lk/etc-contact-us/',
  departmentPhone: 'tel:0112694231',
} as const;

const COPY = {
  officerDemo: ['Officer workspace (development demo)', 'නිලධාරී කාර්ය පුවරුව (සංවර්ධන ආදර්ශය)', 'அதிகாரி பணியிடம் (மேம்பாட்டு மாதிரி)'],
  title: ['Government services', 'රාජ්‍ය සේවා', 'அரச சேவைகள்'],
  banner: ['Government support for farmers', 'ගොවීන් සඳහා රාජ්‍ය සහාය', 'விவசாயிகளுக்கான அரச ஆதரவு'],
  bannerBody: ['Find official support and contact the right public service.', 'නිල සහාය හා අදාළ රාජ්‍ය සේවා සොයාගන්න.', 'உத்தியோகபூர்வ உதவியையும் சரியான அரச சேவையையும் கண்டறியுங்கள்.'],
  fertilizer: ['Fertilizer subsidy', 'පොහොර සහනාධාර', 'உர மானிய உதவி'],
  fertilizerBody: ['Learn how to check seasonal fertilizer support.', 'කන්නයට අදාළ පොහොර සහාය පිළිබඳ විමසන්න.', 'பருவகால உர உதவியைப் பற்றி அறியவும்.'],
  view: ['View details', 'විස්තර බලන්න', 'விவரங்களைக் காண்க'],
  centre: ['Find your Agrarian Service Centre', 'ගොවිජන සේවා මධ්‍යස්ථානය සොයන්න', 'கமநல சேவை நிலையத்தைக் கண்டறியவும்'],
  centreBody: ['Open the official centre directory and search by district.', 'නිල නාමාවලිය විවෘත කර දිස්ත්‍රික්කය අනුව සොයන්න.', 'உத்தியோகபூர்வ பட்டியலைத் திறந்து மாவட்டத்தின்படி தேடுங்கள்.'],
  official: ['Official department website', 'නිල දෙපාර්තමේන්තු වෙබ් අඩවිය', 'உத்தியோகபூர்வ திணைக்கள இணையதளம்'],
  officialBody: ['Browse other public agricultural services.', 'අනෙකුත් රාජ්‍ය කෘෂිකර්ම සේවා බලන්න.', 'பிற அரச விவசாய சேவைகளைப் பாருங்கள்.'],
  noticeTitle: ['Maha season 2026/27', '2026/27 මහ කන්නය', '2026/27 மகா பருவம்'],
  noticeBody: ['A Cabinet briefing dated 5 October 2026 covers fertilizer financial support for the season. Check the official decision and confirm current arrangements with your local centre.', '2026 ඔක්තෝබර් 5 කැබිනට් නිවේදනය කන්නයේ පොහොර මූල්‍ය සහාය ගැන සඳහන් කරයි. නිල තීරණය බලන්න; වත්මන් කටයුතු ඔබේ ප්‍රාදේශීය මධ්‍යස්ථානයෙන් තහවුරු කරන්න.', '2026 அக்டோபர் 5 அமைச்சரவை அறிவிப்பு பருவத்திற்கான உர நிதி உதவியைப் பற்றியது. உத்தியோகபூர்வ முடிவைப் படித்து உள்ளூர் நிலையத்தில் தற்போதைய ஏற்பாடுகளை உறுதிசெய்யுங்கள்.'],
  notice: ['Read official announcement', 'නිල නිවේදනය බලන්න', 'உத்தியோகபூர்வ அறிவிப்பைப் படிக்கவும்'],
  prepare: ['Before visiting your centre', 'මධ්‍යස්ථානයට යාමට පෙර', 'நிலையத்திற்குச் செல்லும் முன்'],
  questions: ['Ask the officer to confirm:', 'නිලධාරියාගෙන් තහවුරු කරගන්න:', 'அதிகாரியிடம் உறுதிப்படுத்த வேண்டியவை:'],
  q1: ['Whether you qualify for this season.', 'මෙම කන්නය සඳහා ඔබ සුදුසුකම් ලබන්නේද?', 'இந்தப் பருவத்திற்கு நீங்கள் தகுதியுள்ளவரா?'],
  q2: ['Which registration and land records are needed.', 'අවශ්‍ය ලියාපදිංචි හා ඉඩම් ලේඛන මොනවාද?', 'தேவையான பதிவு மற்றும் நில ஆவணங்கள் எவை?'],
  q3: ['How and when assistance is provided.', 'සහාය ලබාදෙන්නේ කෙසේද සහ කවදාද?', 'உதவி எவ்வாறு, எப்போது வழங்கப்படும்?'],
  departmentCall: ['Call Agrarian Development', 'ගොවිජන සංවර්ධන දෙපාර්තමේන්තුව අමතන්න', 'கமநல அபிவிருத்தித் திணைக்களத்தை அழைக்கவும்'],
  disclaimer: ['Information only. Govi Saviya AI does not process government applications, confirm eligibility or track payments.', 'තොරතුරු පමණි. Govi Saviya AI මඟින් රාජ්‍ය අයදුම්පත් සැකසීම, සුදුසුකම් තහවුරු කිරීම හෝ ගෙවීම් සොයා බැලීම සිදු නොකරයි.', 'தகவலுக்காக மட்டும். Govi Saviya AI அரச விண்ணப்பங்களைச் செயலாக்காது, தகுதியை உறுதிசெய்யாது, கொடுப்பனவுகளைக் கண்காணிக்காது.'],
  error: ['Unable to open the link or phone dialler.', 'සබැඳිය හෝ දුරකථන ඇමතුම් තිරය විවෘත කළ නොහැක.', 'இணைப்பை அல்லது தொலைபேசி அழைப்புத் திரையைத் திறக்க முடியவில்லை.'],
  back: ['Back', 'ආපසු', 'பின்'],
} as const;


type ServiceId = 'fertilizer' | 'seeds' | 'damage' | 'water' | 'registration' | 'centres' | 'programmes' | 'notices';
type Service = {
  id: ServiceId;
  icon: IconName;
  label: Copy;
  title: Copy;
  description: Copy;
  tint: string;
  ink: string;
  questions?: readonly Copy[];
};

const SERVICES: readonly Service[] = [
  {
    id: 'fertilizer', icon: 'bag-handle', tint: '#FBEBC5', ink: '#81581B',
    label: ['Fertilizer Subsidy', 'පොහොර සහනාධාර', 'உர மானியம்'],
    title: COPY.fertilizer, description: COPY.fertilizerBody,
    questions: [COPY.q1, COPY.q2, COPY.q3],
  },
  {
    id: 'seeds', icon: 'leaf', tint: '#DCEFC5', ink: '#34733C',
    label: ['Seed Distribution', 'බීජ බෙදාහැරීම', 'விதை விநியோகம்'],
    title: ['Government seed distribution', 'රාජ්‍ය වී බීජ බෙදාහැරීම', 'அரச நெல் விதை விநியோகம்'],
    description: ['Ask about seed availability and seasonal distribution programmes.', 'කන්නයට අදාළ බීජ ලබාගත හැකි ආකාරය ගැන විමසන්න.', 'பருவத்திற்கான விதை கிடைக்கும் நிலை மற்றும் விநியோகம் பற்றி விசாரிக்கவும்.'],
    questions: [
      ['Which seed varieties are available?', 'ලබාගත හැකි වී වර්ග මොනවාද?', 'எந்த விதை வகைகள் கிடைக்கும்?'],
      ['Is there a programme for my area?', 'මගේ ප්‍රදේශයට වැඩසටහනක් තිබේද?', 'என் பகுதிக்கு திட்டம் உள்ளதா?'],
      ['Where and when can I collect seeds?', 'බීජ ලබාගත හැක්කේ කොහෙන්ද, කවදාද?', 'விதைகளை எங்கே, எப்போது பெறலாம்?'],
    ],
  },
  {
    id: 'damage', icon: 'shield-checkmark', tint: '#F9DFD7', ink: '#A43C36',
    label: ['Crop Compensation', 'වගා වන්දි', 'பயிர் இழப்பீடு'],
    title: ['Crop compensation and insurance', 'වගා වන්දි සහ රක්ෂණය', 'பயிர் இழப்பீடு மற்றும் காப்புறுதி'],
    description: ['Find out how to report damaged crops and ask about available assistance.', 'වගා හානි වාර්තා කරන ආකාරය හා ලබාගත හැකි සහාය ගැන විමසන්න.', 'பயிர் சேதத்தை அறிவிப்பது மற்றும் கிடைக்கக்கூடிய உதவி பற்றி அறியுங்கள்.'],
    questions: [
      ['Who should receive my damage report?', 'වගා හානි වාර්තාව ලබාදිය යුත්තේ කාටද?', 'சேத அறிக்கையை யாரிடம் வழங்க வேண்டும்?'],
      ['What photographs or records are needed?', 'අවශ්‍ය ඡායාරූප හා ලේඛන මොනවාද?', 'என்ன புகைப்படங்கள் அல்லது ஆவணங்கள் தேவை?'],
      ['Are any relief or insurance options applicable?', 'සහන හෝ රක්ෂණ ක්‍රම අදාළ වේද?', 'நிவாரணம் அல்லது காப்புறுதி பொருந்துமா?'],
    ],
  },
  {
    id: 'water', icon: 'water', tint: '#D9EAFB', ink: '#22649A',
    label: ['Irrigation', 'වාරිමාර්ග', 'நீர்ப்பாசனம்'],
    title: ['Irrigation services', 'වාරිමාර්ග සේවා', 'நீர்ப்பாசன சேவைகள்'],
    description: ['Ask about local water schedules, irrigation facilities and water supply problems.', 'ප්‍රදේශයේ ජල කාලසටහන්, වාරි පහසුකම් හා ජල ගැටලු ගැන විමසන්න.', 'உள்ளூர் நீர் அட்டவணை, நீர்ப்பாசன வசதிகள் மற்றும் நீர் பிரச்சினைகள் பற்றி விசாரிக்கவும்.'],
    questions: [
      ['Where can I check the local water schedule?', 'ජල කාලසටහන බලන්නේ කොහෙන්ද?', 'நீர் அட்டவணையை எங்கே பார்க்கலாம்?'],
      ['Who handles blocked canals or water shortages?', 'ඇළ මාර්ග අවහිරතා හෝ ජල හිඟයට සම්බන්ධ නිලධාරියා කවුද?', 'கால்வாய் அடைப்பு அல்லது நீர் பற்றாக்குறைக்கு யாரை அணுகுவது?'],
    ],
  },
  {
    id: 'registration', icon: 'document-text', tint: '#E8E3FA', ink: '#674AA1',
    label: ['Govt. Registration', 'ගොවි ලියාපදිංචිය', 'அரச பதிவு'],
    title: ['Official farmer and land registration', 'ගොවි හා ඉඩම් ලියාපදිංචිය', 'விவசாயி மற்றும் நிலப் பதிவு'],
    description: ['Find the appropriate office for farmer registration and cultivation records.', 'ගොවි ලියාපදිංචිය සහ වගා ලේඛන සඳහා අදාළ කාර්යාලය සොයන්න.', 'விவசாயி பதிவு மற்றும் பயிர்ச்செய்கை ஆவணங்களுக்கான அலுவலகத்தைக் கண்டறியுங்கள்.'],
    questions: [
      ['How do I register or update my farming details?', 'ගොවි විස්තර ලියාපදිංචි හෝ යාවත්කාලීන කරන්නේ කෙසේද?', 'விவசாய விவரங்களை எவ்வாறு பதிவு அல்லது புதுப்பிப்பது?'],
      ['Which land or identity documents are needed?', 'අවශ්‍ය ඉඩම් හෝ හැඳුනුම් ලේඛන මොනවාද?', 'எந்த நில அல்லது அடையாள ஆவணங்கள் தேவை?'],
    ],
  },
  {
    id: 'centres', icon: 'location', tint: '#DBF0EB', ink: '#1C7665',
    label: ['Service Centres', 'සේවා මධ්‍යස්ථාන', 'சேவை நிலையங்கள்'],
    title: COPY.centre, description: COPY.centreBody,
  },
  {
    id: 'programmes', icon: 'school', tint: '#E6ECCD', ink: '#526B20',
    label: ['Govt. Programmes', 'රාජ්‍ය වැඩසටහන්', 'அரச திட்டங்கள்'],
    title: ['Government agricultural programmes', 'රාජ්‍ය කෘෂිකාර්මික වැඩසටහන්', 'அரச விவசாயத் திட்டங்கள்'],
    description: ['Find out about farmer training, equipment assistance and development opportunities. Availability must be confirmed with the relevant department.', 'ගොවි පුහුණුව, උපකරණ සහාය හා සංවර්ධන අවස්ථා ගැන විමසන්න. ලබාගත හැකි වැඩසටහන් අදාළ දෙපාර්තමේන්තුවෙන් තහවුරු කරගන්න.', 'விவசாயப் பயிற்சி, உபகரண உதவி மற்றும் அபிவிருத்தி வாய்ப்புகள் பற்றி அறியுங்கள். கிடைக்கும் திட்டங்களை சம்பந்தப்பட்ட திணைக்களத்திடம் உறுதிப்படுத்துங்கள்.'],
    questions: [
      ['Are farmer training programmes available in my area?', 'මගේ ප්‍රදේශයේ ගොවි පුහුණු වැඩසටහන් තිබේද?', 'என் பகுதியில் விவசாயப் பயிற்சித் திட்டங்கள் உள்ளனவா?'],
      ['Is there any equipment or farm development assistance?', 'ගොවි උපකරණ හෝ ගොවිපළ සංවර්ධන සහාය තිබේද?', 'உபகரண அல்லது பண்ணை அபிவிருத்தி உதவி உள்ளதா?'],
      ['How do I apply and what are the requirements?', 'අයදුම් කරන්නේ කෙසේද සහ අවශ්‍ය සුදුසුකම් මොනවාද?', 'எவ்வாறு விண்ணப்பிப்பது, தேவையான தகுதிகள் எவை?'],
    ],
  },
  {
    id: 'notices', icon: 'megaphone', tint: '#F9E3C9', ink: '#98541A',
    label: ['Official Notices', 'නිල නිවේදන', 'அரச அறிவிப்புகள்'],
    title: ['Official announcements', 'නිල නිවේදන', 'உத்தியோகபூர்வ அறிவிப்புகள்'],
    description: ['Open official notices and confirm current agricultural programmes with the department.', 'නිල නිවේදන බලන්න. වත්මන් කෘෂිකර්ම වැඩසටහන් දෙපාර්තමේන්තුවෙන් තහවුරු කරන්න.', 'உத்தியோகபூர்வ அறிவிப்புகளைப் படித்து தற்போதைய விவசாயத் திட்டங்களைத் திணைக்களத்திடம் உறுதிப்படுத்தவும்.'],
  },
];

const UI = {
  choose: ['Choose a service', 'සේවාවක් තෝරන්න', 'சேவையைத் தேர்ந்தெடுக்கவும்'],
  ask: ['What to ask the officer', 'නිලධාරියාගෙන් විමසන්න', 'அதிகாரியிடம் கேட்க வேண்டியவை'],
  directory: ['Find service centre', 'සේවා මධ්‍යස්ථානය සොයන්න', 'சேவை நிலையத்தைக் கண்டறியவும்'],
  announcement: ['Official notice', 'නිල නිවේදනය', 'உத்தியோகபூர்வ அறிவிப்பு'],
  learn: ['Government information', 'රාජ්‍ය තොරතුරු', 'அரச தகவல்'],
  info: ['Information only', 'තොරතුරු සඳහා පමණි', 'தகவலுக்காக மட்டும்'],
  official: ['Open department website', 'දෙපාර්තමේන්තු වෙබ් අඩවිය බලන්න', 'திணைக்கள இணையதளத்தைத் திறக்கவும்'],
  seedOffice: ['Seed development centre', 'බීජ සංවර්ධන මධ්‍යස්ථානය', 'விதை அபிவிருத்தி நிலையம்'],
  insuranceOffice: ['Agricultural Insurance Board', 'කෘෂිකාර්මික රක්ෂණ මණ්ඩලය', 'விவசாயக் காப்புறுதிச் சபை'],
  irrigationOffice: ['Irrigation Department', 'වාරිමාර්ග දෙපාර්තමේන්තුව', 'நீர்ப்பாசனத் திணைக்களம்'],
  trainingOffice: ['Extension and Training Centre', 'ව්‍යාප්ති හා පුහුණු මධ්‍යස්ථානය', 'விரிவாக்க மற்றும் பயிற்சி நிலையம்'],
  details: ['Service details', 'සේවා විස්තර', 'சேவை விவரங்கள்'],
  change: ['Change service', 'සේවාව වෙනස් කරන්න', 'சேவையை மாற்றவும்'],
} as const;

const HERO = '#103D2B';
const NOT_FOUND: Copy = ['Service not found', 'සේවාව හමු නොවීය', 'சேவை கிடைக்கவில்லை'];



function useGovernmentUI() {
  const { language } = useTranslation();
  const { colors: C } = useAppTheme();
  const tr = (v: Copy) => v[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C), [C]);
  return { C, tr, s };
}

function InfoNotice() {
  const { C, tr, s } = useGovernmentUI();
  return (
    <View style={s.disclaimer}>
      <Ionicons name="information-circle-outline" size={22} color={C.textSecondary} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={s.disclaimerTitle}>{tr(UI.info)}</Text>
        <Text style={s.caption}>{tr(COPY.disclaimer)}</Text>
      </View>
    </View>
  );
}

// Route: /government-services
export default function GovernmentServicesScreen() {
  const { tr, s } = useGovernmentUI();
  const { width } = useWindowDimensions();
  const columns = width < 350 ? 3 : 4;
  const tileWidth = columns === 3 ? '33.3333%' : '25%';
  const iconSize = Math.max(50, Math.min(68, (width - 28) / columns - 12));
  const bannerMotion = useRef(new Animated.Value(0)).current;
  const iconMotions = useRef(SERVICES.map(() => new Animated.Value(0))).current;

  // Reveal the promotional banner first, then the service shortcuts.
  // Do not block touch input or force an artificial loading screen.
  useEffect(() => {
    let active = true;
    let intro: Animated.CompositeAnimation | undefined;
    let preferenceChanged = false;

    function showIntro(reduceMotion: boolean) {
      if (!active) return;
      intro?.stop();
      if (reduceMotion) {
        bannerMotion.setValue(1);
        iconMotions.forEach(value => value.setValue(1));
        return;
      }

      bannerMotion.setValue(0);
      iconMotions.forEach(value => value.setValue(0));

      intro = Animated.sequence([
        Animated.timing(bannerMotion, {
          toValue: 1,
          duration: 1350,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
          isInteraction: false,
        }),
        Animated.delay(120),
        Animated.stagger(75, iconMotions.map(value =>
          Animated.timing(value, {
            toValue: 1,
            duration: 360,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
            isInteraction: false,
          })
        )),
      ]);
      intro.start();
    }

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      value => {
        preferenceChanged = true;
        showIntro(value);
      }
    );

    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (!preferenceChanged) showIntro(value);
      })
      .catch(() => {
        if (!preferenceChanged) showIntro(true);
      });

    return () => {
      active = false;
      intro?.stop();
      subscription.remove();
    };
  }, [bannerMotion, iconMotions]);

  function openService(id: ServiceId) {
    router.push({
      pathname: '/government-service-details',
      params: { service: id },
    } as Href);
  }

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={s.screen}>
      <StatusBar style="light" />
      <ScrollView
        style={s.menuScroll}
        contentContainerStyle={s.menuContent}
        showsVerticalScrollIndicator={false}
      >
        <ImageBackground source={FIELD} resizeMode="cover" style={s.menuBackdrop}>
          <LinearGradient
            colors={['rgba(8,49,32,0.90)', 'rgba(10,62,38,0.66)', 'rgba(11,57,37,0.94)', '#103D2B']}
            locations={[0, 0.38, 0.70, 1]}
            style={s.menuGradient}
          >
            <View style={s.header}>
              <Pressable
                onPress={back}
                accessibilityRole="button"
                accessibilityLabel={tr(COPY.back)}
                style={s.back}
              >
                <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
              </Pressable>
              <Text style={s.headerTitle}>{tr(COPY.title)}</Text>
            </View>

            {/* Animated agricultural-services promotional banner. */}
            <Animated.View
              style={[
                s.promo,
                {
                  opacity: bannerMotion.interpolate({
                    inputRange: [0, 1], outputRange: [0.4, 1],
                  }),
                  transform: [{
                    translateY: bannerMotion.interpolate({
                      inputRange: [0, 1], outputRange: [20, 0],
                    }),
                  }],
                },
              ]}
            >
              <Animated.View
                accessible={false}
                style={[
                  s.promoGraphic,
                  {
                    transform: [{
                      scale: bannerMotion.interpolate({
                        inputRange: [0, 1], outputRange: [0.84, 1],
                      }),
                    }],
                  },
                ]}
              >
                <View style={s.promoHalo} />
                <View style={s.promoRing}>
                  <LinearGradient
                    colors={['#FCEDC4', '#E7C374']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={s.promoMark}
                  >
                    <Ionicons name="business" size={62} color="#215B3C" />
                  </LinearGradient>
                </View>
                <View style={s.promoLeaf}>
                  <Ionicons name="leaf" size={29} color="#215B3C" />
                </View>
                <View style={s.promoDecor}>
                  <Ionicons name="water" size={17} color="#D9F0DE" />
                </View>
              </Animated.View>
              <Text style={s.promoTitle}>{tr(COPY.banner)}</Text>
              <Text style={s.promoBody}>{tr(COPY.bannerBody)}</Text>
            </Animated.View>

            {/* All shortcuts retain their independent full-screen routes. */}
            <View style={s.menuServices}>
              <Text style={s.choose}>{tr(UI.choose)}</Text>
              <View style={s.grid}>
                {SERVICES.map((item, index) => {
                  const reveal = iconMotions[index];
                  return (
                    <Animated.View
                      key={item.id}
                      style={{
                        width: tileWidth,
                        opacity: reveal.interpolate({
                          inputRange: [0, 1], outputRange: [0.22, 1],
                        }),
                        transform: [
                          { translateY: reveal.interpolate({
                            inputRange: [0, 1], outputRange: [16, 0],
                          }) },
                          { scale: reveal.interpolate({
                            inputRange: [0, 1], outputRange: [0.93, 1],
                          }) },
                        ],
                      }}
                    >
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={tr(item.title)}
                        onPress={() => openService(item.id)}
                        style={({ pressed }) => [s.tile, pressed && s.pressed]}
                      >
                        <View style={[s.circle, {
                          width: iconSize, height: iconSize,
                          borderRadius: iconSize / 2, backgroundColor: item.tint,
                        }]}>
                          <Ionicons name={item.icon} size={iconSize * 0.48} color={item.ink} />
                        </View>
                        <Text style={s.tileLabel}>{tr(item.label)}</Text>
                      </Pressable>
                    </Animated.View>
                  );
                })}
              </View>
            </View>
            {__DEV__ && appConfig.useMockApi && (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({
                  pathname: '/government-service-details',
                  params: { service: 'officer-preview' },
                } as Href)}
                style={s.officerDemo}
              >
                <Ionicons name="shield-checkmark-outline" size={24} color="#EAC879" />
                <Text style={s.officerDemoText}>{tr(COPY.officerDemo)}</Text>
                <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
              </Pressable>
            )}
          </LinearGradient>
        </ImageBackground>
      </ScrollView>
    </SafeAreaView>
  );
}

// Route: /government-service-details?service=<service-id>
// The eight services and registration status use this native details route.
export function GovernmentServiceDetailsScreen() {
  const { service: serviceId } = useLocalSearchParams<{ service?: string }>();
  const { C, tr, s } = useGovernmentUI();
  const service = SERVICES.find(item => item.id === serviceId);

  if (serviceId === 'officer-preview') {
    return <AgriculturalOfficerDashboardScreen />;
  }

  if (serviceId === 'registration-status') {
    return <GovernmentRegistrationStatusScreen />;
  }

  if (service?.id === 'fertilizer') {
    return <FertilizerSubsidyScreen />;
  }

  if (service?.id === 'registration') {
    return <GovernmentFarmerRegistrationScreen />;
  }

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/government-services' as Href);
  }

  async function openLink(url: string) {
    try { await Linking.openURL(url); }
    catch { Alert.alert(tr(COPY.error)); }
  }

  function action(icon: IconName, title: Copy, url: string, secondary = false) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => void openLink(url)}
        style={({ pressed }) => [s.action, secondary && s.secondary, pressed && s.pressed]}
      >
        <Ionicons name={icon} size={22} color={secondary ? C.primary : C.onHeader} />
        <Text style={[s.actionText, secondary && { color: C.primary }]}>{tr(title)}</Text>
        <Ionicons name={url.startsWith('tel:') ? 'chevron-forward' : 'open-outline'} size={17} color={secondary ? C.primary : C.onHeader} />
      </Pressable>
    );
  }

  function announcement() {
    return (
      <View style={s.noticeCard}>
        <View style={s.row}>
          <Ionicons name="calendar-outline" size={21} color={C.primary} />
          <Text style={s.cardTitle}>{tr(COPY.noticeTitle)}</Text>
        </View>
        <Text style={s.body}>{tr(COPY.noticeBody)}</Text>
        {action('document-text-outline', COPY.notice, LINKS.subsidyNotice, true)}
        <Text style={s.caption}>cabinetoffice.gov.lk · 05/10/2026</Text>
      </View>
    );
  }


  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.screen}>
      <StatusBar style="light" />
      <ScrollView key={serviceId ?? 'missing'} style={{ backgroundColor: C.background }}
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}>
        <ImageBackground source={FIELD} resizeMode="cover" style={s.hero}>
          <LinearGradient colors={['rgba(8,49,32,0.94)', 'rgba(15,67,41,0.83)', '#10452F']} style={s.heroInner}>
            <View style={s.header}>
              <Pressable onPress={back} accessibilityRole="button" accessibilityLabel={tr(COPY.back)} style={s.back}>
                <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
              </Pressable>
              <Text style={s.headerTitle}>{tr(COPY.title)}</Text>
            </View>
            <View style={s.heroTitleRow}>
              <View style={{ flex: 1, gap: 8 }}>
                <Text style={s.heroTitle}>{tr(service ? service.title : NOT_FOUND)}</Text>
                {service && <Text style={s.heroBody}>{tr(service.description)}</Text>}
              </View>
              {service && (
                <View style={[s.brandCircle, { backgroundColor: service.tint }]}>
                  <Ionicons name={service.icon} size={40} color={service.ink} />
                </View>
              )}
            </View>
          </LinearGradient>
        </ImageBackground>

        <View style={s.detailsPanel}>
          {service ? (
            <View style={s.details}>
            {service.id === 'notices' && announcement()}

            {service.questions && (
              <View style={s.card}>
                <Text style={s.cardTitle}>{tr(UI.ask)}</Text>
                {service.questions.map((question, i) => (
                  <View key={i} style={s.question}>
                    <Ionicons name="checkmark-circle-outline" size={21} color={C.primary} />
                    <Text style={[s.body, { flex: 1 }]}>{tr(question)}</Text>
                  </View>
                ))}
              </View>
            )}

            {service.id === 'seeds' &&
              action('leaf-outline', UI.seedOffice, LINKS.seeds)}
            {service.id === 'damage' &&
              action('shield-checkmark-outline', UI.insuranceOffice, LINKS.insurance)}
            {service.id === 'water' &&
              action('water-outline', UI.irrigationOffice, LINKS.irrigation)}
            {service.id === 'programmes' &&
              action('school-outline', UI.trainingOffice, LINKS.training)}

            {action(
              'location-outline',
              UI.directory,
              LINKS.centres,
              ['seeds', 'damage', 'water', 'programmes'].includes(service.id)
            )}
            {action('call-outline', COPY.departmentCall, LINKS.departmentPhone, true)}
            {action('globe-outline', UI.official, LINKS.department, true)}

              <InfoNotice />
            </View>
          ) : (
            <Pressable accessibilityRole="button" style={s.action} onPress={back}>
              <Ionicons name="arrow-back" size={21} color={C.onHeader} />
              <Text style={s.actionText}>{tr(COPY.back)}</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: C.background }} />
    </SafeAreaView>
  );
}

const styles = (C: ReturnType<typeof useAppTheme>['colors']) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: HERO },
  hero: { backgroundColor: HERO },
  menuScroll: { flex: 1, backgroundColor: HERO },
  menuContent: { flexGrow: 1 },
  menuBackdrop: { flexGrow: 1, backgroundColor: HERO },
  menuGradient: { flexGrow: 1, paddingHorizontal: 14, paddingBottom: 22, gap: 12 },
  promo: { flexGrow: 1, minHeight: 270, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 22, gap: 13 },
  promoGraphic: { width: 168, height: 148, alignItems: 'center', justifyContent: 'center' },
  promoHalo: { position: 'absolute', width: 148, height: 148, borderRadius: 74, backgroundColor: 'rgba(234,220,158,0.12)', borderWidth: 1, borderColor: 'rgba(250,230,180,0.24)' },
  promoRing: { width: 122, height: 122, borderRadius: 61, borderWidth: 1, borderColor: 'rgba(255,239,184,0.75)', padding: 6 },
  promoMark: { flex: 1, borderRadius: 55, alignItems: 'center', justifyContent: 'center' },
  promoLeaf: { position: 'absolute', width: 44, height: 44, borderRadius: 22, right: 14, bottom: 12, borderWidth: 2, borderColor: '#FBE9B9', backgroundColor: '#DBE9C2', alignItems: 'center', justifyContent: 'center' },
  promoDecor: { position: 'absolute', width: 28, height: 28, borderRadius: 14, left: 17, top: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', backgroundColor: 'rgba(113,166,131,0.55)', alignItems: 'center', justifyContent: 'center' },
  promoTitle: { color: '#FFFFFF', textAlign: 'center', fontSize: 29, fontWeight: '900', lineHeight: 37 },
  promoBody: { color: '#E7F0E7', textAlign: 'center', maxWidth: 400, fontSize: 14, lineHeight: 23 },
  officerDemo: { marginTop: 6, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: '#FFFFFF50', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF15' },
  officerDemoText: { flex: 1, color: '#FFFFFF', fontWeight: '700', fontSize: 14, lineHeight: 21 },
  menuServices: { paddingTop: 16, paddingBottom: 4, gap: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.16)' },
  heroInner: { paddingHorizontal: 14, paddingBottom: 24, gap: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 9 },
  back: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#FFFFFF', fontSize: 21, fontWeight: '800', flex: 1 },
  heroTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6 },
  heroTitle: { color: '#FFFFFF', fontSize: 27, lineHeight: 35, fontWeight: '900' },
  heroBody: { color: '#E1EEE1', fontSize: 13, lineHeight: 21 },
  brandCircle: { width: 78, height: 78, borderRadius: 39, backgroundColor: 'rgba(255,255,255,0.13)', borderWidth: 1, borderColor: 'rgba(255,234,180,0.4)', alignItems: 'center', justifyContent: 'center' },
  leafBadge: { width: 26, height: 26, borderRadius: 13, position: 'absolute', right: 2, bottom: 2, backgroundColor: '#F5D78F', alignItems: 'center', justifyContent: 'center' },
  choose: { color: '#E1EEE1', fontWeight: '700', fontSize: 14, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 15 },
  tile: { width: '100%', alignItems: 'center', justifyContent: 'flex-start', paddingHorizontal: 3, minHeight: 106, gap: 7 },
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.45)' },
  tileLabel: { color: '#E5F0E8', fontSize: 12, lineHeight: 17, minHeight: 34, fontWeight: '600', textAlign: 'center', width: '100%' },
  pressed: { opacity: 0.72, transform: [{ scale: 0.97 }] },
  details: { gap: 13 },
  detailsPanel: { flexGrow: 1, backgroundColor: C.background, paddingHorizontal: 16, paddingTop: 21, paddingBottom: 26, borderTopLeftRadius: 25, borderTopRightRadius: 25, marginTop: -12, gap: 13 },
  body: { color: C.textSecondary, fontSize: 14, lineHeight: 22 },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 19 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  card: { backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, padding: 15, borderRadius: 17, gap: 12 },
  noticeCard: { backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 17, padding: 15, gap: 10 },
  cardTitle: { flexShrink: 1, color: C.text, fontSize: 16, lineHeight: 23, fontWeight: '800' },
  question: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  action: { backgroundColor: C.header, minHeight: 52, borderRadius: 14, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 11, borderWidth: 1, borderColor: C.header },
  secondary: { backgroundColor: C.surface, borderColor: C.border },
  actionText: { flex: 1, color: C.onHeader, fontSize: 14, lineHeight: 22, fontWeight: '800' },
  disclaimer: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 13 },
  disclaimerTitle: { color: C.text, fontSize: 13, fontWeight: '700' },
});
