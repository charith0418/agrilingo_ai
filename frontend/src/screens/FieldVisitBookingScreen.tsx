import React, {
  useMemo,
  useRef,
  useState,
} from 'react';

import ConsultationServicePicker, {
  ConsultationGraphic,
} from '@/components/consultation/ConsultationServicePicker';

import ConsultationEntryLoader from
  '@/components/consultation/ConsultationEntryLoader';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import Ionicons from '@expo/vector-icons/Ionicons';

import { StatusBar } from 'expo-status-bar';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import {
  useAppTheme,
  type ThemeColors,
} from '@/context/ThemeContext';

import {
  useTranslation,
} from '@/context/LanguageContext';

import {
  useSession,
} from '@/context/SessionContext';

import PhotoAttachments from '@/components/consultation/PhotoAttachments';
import RemoteGuidance from '@/components/consultation/RemoteGuidance';
import VolunteerSelector, { type VolunteerChoice } from '@/components/consultation/VolunteerSelector';
import { CONSULTATION_DEMO, SPECIALTIES, useConsultationCopy } from '@/components/consultation/consultationCopy';

import BookingLocationPicker from
  '@/components/consultation/BookingLocationPicker';

import {
  EMPTY_FIELD_LOCATION,
  type FieldLocation,
} from '@/services/locationService';

import {
  clearVisitAssessment,
  getVisitAssessment,
  type AssessmentAttachment,
} from '@/services/visitAssessmentDraft';

import type {
  FieldSurvey,
  AssessmentAnalysis,
} from '@/screens/FieldAssessmentScreen';

// ==========================================
// TYPES
// ==========================================

type VisitType =
  | 'field'
  | 'remote';

type VisitTime =
  | 'morning'
  | 'afternoon';

export type AppointmentRequest = {

  type: VisitType;
  volunteerId: string;
  photoUris: string[];

  preferredDate: string;

  preferredTime: VisitTime;

  fieldLocation: FieldLocation;

  directions: string;

  notes: string;

  assessment: {
    survey: FieldSurvey;
    analysis: AssessmentAnalysis | null;
  } | null;

  consent: true;
};

type Props = {

  onRequestVisit?: (
    request: AppointmentRequest,
  ) => Promise<{
    requestId: string;
  }>;

};

// ==========================================
// MULTILINGUAL TEXT
// ==========================================

const COPY = {

  title: [
    'Expert Guidance',
    'විශේෂඥ උපදේශනය',
    'நிபுணர் ஆலோசனை',
  ],

  type: [
    'How would you like us to help?',
    'අප ඔබට සහාය විය යුත්තේ කෙසේද?',
    'நாங்கள் எவ்வாறு உதவ வேண்டும்?',
  ],

  chooseHelp: [
    'Choose the support that suits you.',
    'ඔබට ගැළපෙන සහාය තෝරන්න.',
    'உங்களுக்கு ஏற்ற உதவியைத் தேர்வு செய்யுங்கள்.',
  ],

  // ========================================
  // FIELD VISIT
  // ========================================

  field: [
    'Visit My Paddy Field',
    'මගේ කුඹුරට පැමිණෙන්න',
    'எனது நெல் வயலுக்கு வருகை',
  ],

  fieldHelp: [
    'Arrange an agricultural expert to visit your paddy field and provide practical guidance.',
    'ඔබේ කුඹුරට කෘෂිකාර්මික විශේෂඥයෙකු පැමිණ පරීක්ෂා කර උපදෙස් ලබාදීමට සංචාරයක් සකස් කරන්න.',
    'உங்கள் நெல் வயலை நேரில் பார்வையிட்டு விவசாய ஆலோசனை வழங்க ஏற்பாடு செய்யுங்கள்.',
  ],

  fieldTag: [
    'On-site inspection',
    'කෙත්බිම් පරීක්ෂාව',
    'நேரடி வயல் ஆய்வு',
  ],

  fieldFee: [
    'Visit Fee Applies',
    'සංචාර ගාස්තුවක් අදාළ වේ',
    'வயல் பார்வைக் கட்டணம் உண்டு',
  ],

  fieldFeeHelp: [
    'The visit fee will be confirmed before your appointment.',
    'ඔබේ හමුව තහවුරු කිරීමට පෙර සංචාර ගාස්තුව දැනුම් දෙනු ලැබේ.',
    'உங்கள் முன்பதிவுக்கு முன் பார்வைக் கட்டணம் உறுதிப்படுத்தப்படும்.',
  ],

  // ========================================
  // REMOTE GUIDANCE
  // ========================================

  remote: [
    'Talk to an Expert',
    'විශේෂඥ උපදෙස් ලබාගන්න',
    'நிபுணரிடம் ஆலோசனை பெறுங்கள்',
  ],

  remoteHelp: [
    'Discuss your farming problems and receive agricultural guidance without arranging a field visit.',
    'කෙත්බිම් සංචාරයක් නොමැතිව ඔබේ වගා ගැටලු සාකච්ඡා කර කෘෂිකාර්මික උපදෙස් ලබාගන්න.',
    'வயல் பார்வையின்றி உங்கள் விவசாய பிரச்சினைகளைப் பேசி ஆலோசனை பெறுங்கள்.',
  ],

  remoteTag: [
    'No travel required',
    'ගමන් කිරීම අවශ්‍ය නැත',
    'பயணம் தேவையில்லை',
  ],

  remoteFee: [
    'FREE',
    'නොමිලේ',
    'இலவசம்',
  ],

  remoteFeeHelp: [
    'No consultation charge.',
    'උපදේශන ගාස්තුවක් නැත.',
    'ஆலோசனைக் கட்டணம் இல்லை.',
  ],

  // ========================================
  // ASSESSMENT ATTACHMENT
  // ========================================

  attached: [
    'Assessment attached',
    'ඇගයීම අමුණා ඇත',
    'மதிப்பீடு இணைக்கப்பட்டது',
  ],

  photos: [
    'photos',
    'ඡායාරූප',
    'படங்கள்',
  ],

  detach: [
    'Remove attachment',
    'ඇමුණුම ඉවත් කරන්න',
    'இணைப்பை அகற்று',
  ],

  noAttachment: [
    'An assessment report is optional.',
    'ඇගයීම් වාර්තාවක් අත්‍යවශ්‍ය නොවේ.',
    'மதிப்பீட்டு அறிக்கை விருப்பமானது.',
  ],

  expired: [
    'The previous assessment is no longer available. You can continue without it.',
    'පෙර ඇගයීම ලබාගත නොහැක. එය නොමැතිව ඉදිරියට යා හැක.',
    'முந்தைய மதிப்பீடு கிடைக்கவில்லை. அது இல்லாமல் தொடரலாம்.',
  ],

  // ========================================
  // FARMING PROBLEMS
  // ========================================

  problem: [
    'What do you need help with?',
    'ඔබට අවශ්‍ය සහාය කුමක්ද?',
    'எதற்கு உதவி தேவை?',
  ],

  disease: [
    'Paddy disease',
    'වී රෝග',
    'நெல் நோய்',
  ],

  growth: [
    'Crop growth',
    'වගා වර්ධනය',
    'பயிர் வளர்ச்சி',
  ],

  nutrition: [
    'Fertilizer and soil',
    'පොහොර හා පස',
    'உரம் மற்றும் மண்',
  ],

  other: [
    'Other farming issue',
    'වෙනත් වගා ගැටලුවක්',
    'வேறு விவசாய பிரச்சினை',
  ],

  notes: [
    'Additional notes (optional)',
    'අමතර සටහන් (විකල්ප)',
    'கூடுதல் குறிப்புகள் (விருப்பம்)',
  ],

  noteHelp: [
    'Briefly describe your farming problem.',
    'ඔබේ වගා ගැටලුව කෙටියෙන් විස්තර කරන්න.',
    'உங்கள் விவசாய பிரச்சினையைச் சுருக்கமாக விவரிக்கவும்.',
  ],

  // ========================================
  // LOCATION
  // ========================================

  town: [
    'Town or village',
    'නගරය හෝ ගම',
    'ஊர் அல்லது கிராமம்',
  ],

  direction: [
    'Directions / nearby landmark',
    'කෙත්බිමට යන මාර්ගය / ආසන්න සලකුණ',
    'வழி / அருகிலுள்ள அடையாளம்',
  ],

  directionHelp: [
    'Confirm a field GPS position or provide directions.',
    'කෙත්බිමේ GPS ස්ථානය තහවුරු කරන්න හෝ මාර්ග විස්තර ලබාදෙන්න.',
    'வயலின் GPS இடத்தை உறுதிப்படுத்தவும் அல்லது வழியை வழங்கவும்.',
  ],

  remotePrivacy: [
    'Your town is sufficient for remote guidance. GPS and travel directions are not required.',
    'දුරස්ථ උපදෙස් සඳහා ඔබේ නගරය ප්‍රමාණවත්ය. GPS හෝ මාර්ග විස්තර අවශ්‍ය නොවේ.',
    'தொலை ஆலோசனைக்கு உங்கள் ஊர் போதுமானது. GPS அல்லது வழி விவரங்கள் தேவையில்லை.',
  ],

  // ========================================
  // APPOINTMENT DATE AND TIME
  // ========================================

  date: [
    'Preferred date',
    'කැමති දිනය',
    'விரும்பும் தேதி',
  ],

  otherDate: [
    'Other date (YYYY-MM-DD)',
    'වෙනත් දිනය (YYYY-MM-DD)',
    'வேறு தேதி (YYYY-MM-DD)',
  ],

  time: [
    'Preferred time',
    'කැමති වේලාව',
    'விரும்பும் நேரம்',
  ],

  morning: [
    'Morning',
    'පෙරවරු',
    'காலை',
  ],

  afternoon: [
    'Afternoon',
    'පස්වරු',
    'பிற்பகல்',
  ],

  // ========================================
  // CONSENT
  // ========================================

  consent: [
    'I agree to share my selected location, notes and attached assessment with the assigned service provider.',
    'තෝරාගත් ස්ථානය, සටහන් සහ අමුණා ඇති ඇගයීම පත් කළ සේවා සපයන්නා සමඟ බෙදාගැනීමට එකඟ වෙමි.',
    'தேர்ந்த இடம், குறிப்புகள் மற்றும் இணைக்கப்பட்ட மதிப்பீட்டை நியமிக்கப்பட்ட சேவை வழங்குநருடன் பகிர ஒப்புக்கொள்கிறேன்.',
  ],

  remoteConsent: [
    'I agree to share my town, notes and attached assessment with the assigned service provider.',
    'මගේ නගරය, සටහන් සහ අමුණා ඇති ඇගයීම පත් කළ සේවා සපයන්නා සමඟ බෙදාගැනීමට එකඟ වෙමි.',
    'எனது ஊர், குறிப்புகள் மற்றும் இணைக்கப்பட்ட மதிப்பீட்டை நியமிக்கப்பட்ட சேவை வழங்குநருடன் பகிர ஒப்புக்கொள்கிறேன்.',
  ],

  photoConsent: [
    'An attached assessment may include your uploaded photographs.',
    'අමුණා ඇති ඇගයීමට ඔබ උඩුගත කළ ඡායාරූප ඇතුළත් විය හැක.',
    'இணைக்கப்பட்ட மதிப்பீட்டில் நீங்கள் பதிவேற்றிய படங்கள் இருக்கலாம்.',
  ],

  // ========================================
  // AUTHENTICATION
  // ========================================

  signIn: [
    'Sign in to request guidance',
    'උපදෙස් ඉල්ලීමට පිවිසෙන්න',
    'ஆலோசனை கோர உள்நுழைக',
  ],

  signInHelp: [
    'Sign in to submit your consultation request.',
    'උපදේශන ඉල්ලීම යැවීමට පිවිසෙන්න.',
    'ஆலோசனை கோரிக்கையை அனுப்ப உள்நுழைக.',
  ],

  // ========================================
  // STATUS MESSAGES
  // ========================================

  submit: [
    'Request appointment',
    'හමුවක් ඉල්ලන්න',
    'முன்பதிவைக் கோருக',
  ],

  offline: [
    'The booking service is not connected yet. No appointment or payment will be created.',
    'වෙන්කිරීම් සේවාව තවම සම්බන්ධ නැත. වෙන්කිරීමක් හෝ ගෙවීමක් සිදු නොවේ.',
    'முன்பதிவு சேவை இன்னும் இணைக்கப்படவில்லை. முன்பதிவோ கட்டணமோ உருவாக்கப்படாது.',
  ],

  invalid: [
    'Confirm your service, town, date and sharing consent. Field visits require a GPS pin or directions.',
    'සේවාව, නගරය, දිනය සහ එකඟතාව තහවුරු කරන්න. ක්ෂේත්‍ර සංචාරයට GPS ස්ථානය හෝ මාර්ග විස්තර අවශ්‍යයි.',
    'சேவை, ஊர், தேதி மற்றும் ஒப்புதலை உறுதிப்படுத்தவும். வயல் பார்வைக்கு GPS இடம் அல்லது வழி தேவை.',
  ],

  failed: [
    'Unable to submit. Please try again.',
    'යැවීමට නොහැකි විය. නැවත උත්සාහ කරන්න.',
    'அனுப்ப முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
  ],

  sent: [
    'Request submitted — awaiting confirmation',
    'ඉල්ලීම යවා ඇත — තහවුරු කිරීම අපේක්ෂාවෙන්',
    'கோரிக்கை அனுப்பப்பட்டது — உறுதிப்படுத்தல் நிலுவையில்',
  ],

  // ========================================
  // GENERAL BUTTONS
  // ========================================

  back: [
    'Back',
    'ආපසු',
    'பின்',
  ],

  continue: [
    'Continue',
    'ඉදිරියට',
    'தொடரவும்',
  ],

  change: [
    'Change',
    'වෙනස් කරන්න',
    'மாற்று',
  ],

  selected: [
    'Selected service',
    'තෝරාගත් සේවාව',
    'தேர்ந்தெடுத்த சேவை',
  ],

  feeTitle: [
    'Service information',
    'සේවා තොරතුරු',
    'சேவை தகவல்',
  ],

  stepOne: [
    'Choose your guidance',
    'ඔබට අවශ්‍ය සහාය තෝරන්න',
    'உங்கள் ஆலோசனையைத் தேர்ந்தெடுங்கள்',
  ],

  stepTwo: [
    'Request details',
    'ඉල්ලීමේ විස්තර',
    'கோரிக்கை விவரங்கள்',
  ],

} as const;

// ==========================================
// AVAILABLE PROBLEMS
// ==========================================

type Key = keyof typeof COPY;

const PROBLEMS = [
  'disease',
  'growth',
  'nutrition',
  'other',
] as const;

type Problem =
  typeof PROBLEMS[number];

// ==========================================
// DATE UTILITIES
// ==========================================

function dateValue(d: Date) {

  return `${d.getFullYear()}-${String(
    d.getMonth() + 1,
  ).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;

}

function validDate(value: string) {

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {

    return false;

  }

  const [year, month, day] =
    value.split('-').map(Number);

  return (

    dateValue(
      new Date(
        year,
        month - 1,
        day,
      ),
    ) === value &&

    value >= dateValue(new Date())

  );

}

// ==========================================
// MAIN SCREEN
// ==========================================

export default function FieldVisitBookingScreen(
  props: Props = {},
) {

  const { draftId, mode } = useLocalSearchParams<{
    draftId?: string;
    mode?: 'field' | 'choose';
  }>();

  // Direct dashboard entry opens physical booking.
  // Assessment entry keeps the consultation picker,
  // unless physical booking was explicitly requested.
  const directField =
    mode === 'field' ||
    (mode !== 'choose' && !draftId);

  const { user } = useSession();

  const owner = user?.id
    ? String(user.id)
    : null;

  const attached = getVisitAssessment(

    typeof draftId === 'string'
      ? draftId
      : undefined,

    owner,

  );

  return (

    <BookingForm
      key={`${owner ?? 'guest'}:${attached?.id ?? 'none'}:${directField ? 'field' : 'choose'}`}
      attached={attached}
      missing={!!draftId && !attached}
      directField={directField}
      onRequestVisit={props.onRequestVisit}
    />

  );
}

// ==========================================
// BOOKING FORM
// ==========================================

function BookingForm({

  attached,

  missing,

  directField,

  onRequestVisit,

}: Props & {

  attached:
    AssessmentAttachment | null;

  missing: boolean;

  directField: boolean;

}) {

  const router = useRouter();
  const tr = useConsultationCopy();

  const { status } = useSession();

  const { language } =
    useTranslation();

  const {
    dark,
    colors: C,
  } = useAppTheme();

  const s = useMemo(
    () => styles(C),
    [C],
  );

  const t = (key: Key) =>
    COPY[key][
      language === 'si'
        ? 1
        : language === 'ta'
          ? 2
          : 0
    ];

  // ========================================
  // STATE
  // ========================================

  const [step, setStep] =
    useState<1 | 2>(directField ? 2 : 1);

  const [type, setType] =
    useState<VisitType | null>(directField ? 'field' : null);

  const [opening, setOpening] =
    useState(directField);

  const [report, setReport] =
    useState(attached);

  const [location, setLocation] =
    useState<FieldLocation>(

      attached

        ? {
            town: attached.survey.location,

            pin: attached.survey.fieldPin,
          }

        : EMPTY_FIELD_LOCATION,

    );

  const [volunteer, setVolunteer] = useState<VolunteerChoice | null>(null);
  const [volunteerConfirmed, setVolunteerConfirmed] = useState(false);
  const [visitStage, setVisitStage] = useState<"details" | "schedule">("details");
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const demoBooking = CONSULTATION_DEMO;

  const [problem, setProblem] =
    useState<Problem | null>(null);

  const [date, setDate] =
    useState('');

  const [time, setTime] =
    useState<VisitTime>('morning');

  const directions = '';

  const [notes, setNotes] =
    useState('');

  const [consent, setConsent] =
    useState(false);

  const [sending, setSending] =
    useState(false);

  const [requestId, setRequestId] =
    useState<string | null>(null);

  const lock = useRef(false);

  // ========================================
  // AVAILABLE DATES
  // ========================================

  const dates = Array.from(

    { length: 7 },

    (_, i) => {

      const d = new Date();

      d.setDate(d.getDate() + i);

      return dateValue(d);

    },

  );

  const town = location.town.trim();
  const fieldReady = town.trim().length > 0;
  const valid = type === 'field' && !!volunteer && fieldReady && validDate(date) && consent;
  const currentStage = !volunteerConfirmed ? 1 : visitStage === 'details' ? 2 : 3;

  // ========================================
  // NAVIGATION
  // ========================================

  function back() {
    if (sending) return;

    if (step === 2 && !requestId) {
      if (type === 'field' && volunteerConfirmed) {
        if (visitStage === 'schedule') setVisitStage('details');
        else setVolunteerConfirmed(false);
        return;
      }

      if (!directField) {
        setStep(1);
        return;
      }
    }

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  // ========================================
  // REMOVE ASSESSMENT
  // ========================================

  function removeReport() {

    if (report) {

      clearVisitAssessment(
        report.id,
      );

    }

    setReport(null);

    setConsent(false);

  }

  // ========================================
  // SELECT CONSULTATION TYPE
  // ========================================

  function selectType(
    next: VisitType,
  ) {

    if (
      sending ||
      type === next
    ) {

      return;

    }

    setType(next);
    setVisitStage('details');
    setVolunteer(null);
    setVolunteerConfirmed(false);
    setConsent(false);

  }

  // ========================================
  // SUBMIT REQUEST
  // ========================================

  async function submit() {

    if (
      lock.current ||
      requestId
    ) {

      return;

    }

    if (demoBooking) {
      if (valid) Alert.alert(
        tr(['Demo request reviewed', 'ආදර්ශ ඉල්ලීම පරීක්ෂා කරන ලදී', 'மாதிரி கோரிக்கை சரிபார்க்கப்பட்டது']),
        tr(['No appointment, volunteer notification or payment was created.', 'හමුවක්, උපදේශක දැනුම්දීමක් හෝ ගෙවීමක් සිදු නොවීය.', 'முன்பதிவு, நிபுணர் அறிவிப்பு அல்லது கட்டணம் எதுவும் உருவாக்கப்படவில்லை.']),
      );
      return;
    }

    if (status !== 'signedIn') {

      router.push('/login');

      return;

    }

    if (!onRequestVisit) {

      Alert.alert(
        t('title'),
        t('offline'),
      );

      return;

    }

    if (type !== 'field' || !volunteer || !valid || volunteer.id.startsWith('demo-')) {

      Alert.alert(
        t('title'),
        t('invalid'),
      );

      return;

    }

    if (!location.pin) {
      Alert.alert(
        t('title'),
        tr([
          'Please confirm the exact GPS location before submitting a live visit request.',
          'සැබෑ හමුවක් ඉල්ලීමට පෙර නිවැරදි GPS ස්ථානය තහවුරු කරන්න.',
          'உண்மையான வருகைக் கோரிக்கைக்கு முன் சரியான GPS இடத்தை உறுதிப்படுத்தவும்.',
        ])
      );

      setVisitStage('details');

      return;
    }

    lock.current = true;

    setSending(true);

    try {

      const response =
        await onRequestVisit({

          type,
          volunteerId: volunteer.id,
          photoUris: [...photoUris],
          preferredDate: date,

          preferredTime: time,

          consent: true,

          notes: [

            problem
              ? COPY[problem][0]
              : '',

            notes.trim(),

          ]
            .filter(Boolean)
            .join('\n'),

          fieldLocation: {

            town,

            pin: location.pin,

          },

          directions: directions.trim(),

          assessment:

            report

              ? {
                  survey: {

                    ...report.survey,

                    fieldPin: null,

                  },

                  analysis:
                    report.analysis,
                }

              : null,

        });

      if (!response?.requestId) {

        throw new Error(
          'Missing server request ID',
        );

      }

      if (report) {

        clearVisitAssessment(
          report.id,
        );

      }

      setRequestId(
        response.requestId,
      );

    } catch {

      Alert.alert(
        t('title'),
        t('failed'),
      );

    } finally {

      lock.current = false;

      setSending(false);

    }

  }

  // ========================================
  // SECTION HEADING
  // ========================================

  function heading(

    label: string,

    icon:
      keyof typeof Ionicons.glyphMap,

  ) {

    return (

      <View style={s.row}>

        <View style={s.icon}>

          <Ionicons

            name={icon}

            size={21}

            color={C.primary}

          />

        </View>

        <Text style={s.heading}>

          {label}

        </Text>

      </View>

    );

  }

  // ========================================
  // SELECTABLE CHIP
  // ========================================

  function choose(

    label: string,

    selected: boolean,

    action: () => void,

  ) {

    return (

      <Pressable

        key={label}

        disabled={sending}

        onPress={action}

        accessibilityRole="button"

        accessibilityState={{
          selected,
          disabled: sending,
        }}

        style={[

          s.chip,

          selected && s.active,

        ]}

      >

        <Text

          style={[

            s.label,

            selected && {
              color: C.primary,
            },

          ]}

        >

          {label}

        </Text>

      </Pressable>

    );

  }

  // ========================================
  // SERVICE FEE BADGE
  // ========================================

function feeBadge(v: VisitType) {

  const isFree =
    v === 'remote';

  const background = isFree

    ? dark
      ? '#234B35'
      : '#E2F3E5'

    : dark
      ? '#482824'
      : '#FBE4E0';

  const foreground = isFree

    ? dark
      ? '#A8E0A0'
      : '#22643A'

    : dark
      ? '#FFB4A8'
      : '#B94336';

  return (

    <View
      style={[
        s.feeBadge,
        {
          backgroundColor:
            background,
        },
      ]}
    >

      <Ionicons
        name={
          isFree
            ? 'checkmark-circle'
            : 'wallet-outline'
        }

        size={18}

        color={foreground}
      />

      <Text
        style={[
          s.feeText,
          {
            color:
              foreground,
          },
        ]}
      >

        {t(
          isFree
            ? 'remoteFee'
            : 'fieldFee'
        )}

      </Text>

    </View>

  );
}

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (

    <SafeAreaView

      style={s.screen}

      edges={[
        'top',
        'bottom',
        'left',
        'right',
      ]}

    >

      <StatusBar

        style={
          dark
            ? 'light'
            : 'dark'
        }

      />

      {/* HEADER */}

      <View style={s.header}>

        <Pressable

          accessibilityRole="button"

          accessibilityLabel={
            t('back')
          }

          onPress={back}

          style={s.back}

        >

          <Ionicons

            name="arrow-back"

            size={24}

            color={C.primary}

          />

        </Pressable>

        <View style={{ flex: 1 }}>

          <Text style={s.title}>
            {directField
              ? tr(['Book a Field Visit', 'කුඹුරට පැමිණීම වෙන්කරන්න', 'வயல் வருகையை முன்பதிவு செய்க'])
              : t('title')}
          </Text>

          <Text style={s.small}>
            {step === 1
              ? t('stepOne')
              : type === 'remote'
                ? tr(['Chat with a volunteer', 'දුරකථනයෙන් උපදෙස්', 'தன்னார்வலருடன் உரையாடல்'])
                : !volunteerConfirmed
                  ? tr(['Choose a specialist', 'සුදුසු උපදේශකයෙකු තෝරන්න', 'நிபுணரைத் தேர்ந்தெடுங்கள்'])
                  : visitStage === 'details'
                    ? tr(['Your field details', 'කුඹුරේ විස්තර', 'வயல் விவரங்கள்'])
                    : tr(['Choose a date and review', 'දිනය තෝරා පරීක්ෂා කරන්න', 'தேதியைத் தேர்ந்து சரிபார்க்கவும்'])}
          </Text>

        </View>

        <Ionicons

          name="leaf-outline"

          color={C.primary}

          size={24}

        />

      </View>

      {!opening && !requestId && step === 2 && type === 'field' && (
        <View style={s.wizardSteps}>
          {[
            tr(['Specialist', 'උපදේශකයා', 'நிபுணர்']),
            tr(['Your field', 'කුඹුර', 'வயல்']),
            tr(['Date & review', 'දිනය', 'தேதி']),
          ].map((label, i) => {
            const n = i + 1;
            const reached = currentStage >= n;
            return (
              <View key={n} style={s.wizardStep}>
                <View style={[s.stepCircle, { backgroundColor: reached ? C.header : C.surface, borderColor: reached ? C.header : C.border }]}>
                  {currentStage > n ? <Ionicons name="checkmark" size={16} color={C.onHeader} /> : <Text style={{ color: reached ? C.onHeader : C.textSecondary, fontWeight: '700' }}>{n}</Text>}
                </View>
                <Text style={[s.stepLabel, { color: reached ? C.text : C.textSecondary, fontWeight: currentStage === n ? '800' : '500' }]}>{label}</Text>
              </View>
            );
          })}
        </View>
      )}

      <ScrollView

        key={step === 1 ? 'choose' : type + ':' + volunteerConfirmed + ':' + visitStage}

        showsVerticalScrollIndicator={
          false
        }

        contentContainerStyle={
          s.content
        }

        keyboardShouldPersistTaps="handled"

      >

        {/* REQUEST SUCCESS */}

        {opening ? (
          <ConsultationEntryLoader
            service="field"
            onDone={() => setOpening(false)}
          />
        ) : requestId ? (

          <View style={s.card}>

            <Ionicons

              name="checkmark-circle"

              size={44}

              color={C.success}

            />

            <Text style={s.heading}>

              {t('sent')}

            </Text>

            <Text

              selectable

              style={s.label}

            >

              {requestId}

            </Text>

          </View>

        ) : step === 1 ? (
          <ConsultationServicePicker
            onSelect={service => {
              selectType(service);
              setStep(2);
            }}
          />
        ) : type === 'remote' ? (
          <RemoteGuidance
            assessmentPhotoCount={report?.survey.points.reduce((total, point) => total + point.photos.length, 0) ?? 0}
            onFieldVisit={() => {
              setType('field');
              setVisitStage('details');
              setVolunteer(null);
              setVolunteerConfirmed(false);
              setConsent(false);
            }}
          />
        ) : !volunteerConfirmed ? (
          <VolunteerSelector
            value={volunteer}
            onChange={v => { setVolunteer(v); setConsent(false); }}
            onContinue={() => { if (volunteer) { setVisitStage('details'); setVolunteerConfirmed(true); } }}
          />
        ) : (

          // ==================================
          // STEP 2 - REQUEST DETAILS
          // ==================================

          <>

            {volunteer && (
              <View style={[s.card, { flexDirection: 'row', alignItems: 'center' }]}>
                <ConsultationGraphic service="field" size={60} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={s.small}>{tr(['Selected specialist', 'තෝරාගත් උපදේශකයා', 'தேர்ந்த நிபுணர்'])}</Text>
                  <Text style={s.label}>{volunteer.name}</Text>
                  <Text style={s.small}>{tr(SPECIALTIES[volunteer.specialty])}</Text>
                </View>
                <Pressable accessibilityRole="button" disabled={sending} onPress={() => { setVisitStage('details'); setVolunteerConfirmed(false); setConsent(false); }}>
                  <Text style={s.link}>{t('change')}</Text>
                </Pressable>
              </View>
            )}

            {visitStage === 'details' ? (
            <>
            <Text style={s.intro}>{tr(['Where is your paddy field?', 'ඔබේ කුඹුර කොහේද?', 'உங்கள் நெல் வயல் எங்கே?'])}</Text>
            {/* FIELD VISIT LOCATION */}

<View style={s.card}>

  <BookingLocationPicker
    value={location}

    onChange={v => {
      if (!lock.current) {
        setLocation(v);
        setConsent(false);
      }
    }}
  />

</View>

{/* ATTACHED ASSESSMENT */}

            {report ? (

              <View

                style={[

                  s.card,

                  {
                    backgroundColor:
                      C.primaryLight,
                  },

                ]}

              >

                {heading(

                  t('attached'),

                  'document-text-outline',

                )}

                <Text style={s.label}>

                  {report.survey.name}

                  {' · '}

                  {report.survey.location}

                </Text>

                <Text style={s.small}>

                  {report.survey.points.reduce(

                    (total, point) =>

                      total +
                      point.photos.length,

                    0,

                  )}

                  {' '}

                  {t('photos')}

                </Text>

                <Pressable

                  disabled={sending}

                  onPress={removeReport}

                  accessibilityRole="button"

                >

                  <Text style={s.link}>

                    {t('detach')}

                  </Text>

                </Pressable>

              </View>

            ) : (

              <Text style={s.small}>

                {t(

                  missing

                    ? 'expired'

                    : 'noAttachment',

                )}

              </Text>

            )}

            {/* FARMING PROBLEM */}

            <View style={s.card}>

              {heading(

                t('problem'),

                'leaf-outline',

              )}

              <View style={s.chips}>

                {PROBLEMS.map(p =>

                  choose(

                    t(p),

                    problem === p,

                    () => {

                      setProblem(

                        problem === p

                          ? null

                          : p,

                      );

                      setConsent(false);

                    },

                  ),

                )}

              </View>

              <Text style={s.label}>

                {t('notes')}

              </Text>

              <TextInput

                editable={!sending}

                value={notes}

                onChangeText={v => {

                  setNotes(v);

                  setConsent(false);

                }}

                style={[

                  s.input,

                  {
                    minHeight: 90,
                  },

                ]}

                multiline

                textAlignVertical="top"

                placeholder={
                  t('noteHelp')
                }

                placeholderTextColor={
                  C.textSecondary
                }

              />

            </View>

            <View style={s.card}>
              <PhotoAttachments
                value={photoUris}
                onChange={v => { setPhotoUris(v); setConsent(false); }}
                disabled={sending}
              />
            </View>

            {!fieldReady && (
              <Text style={s.small}>
  {tr([
    'Select your town or confirm your GPS location to continue.',
    'ඉදිරියට යාමට නගරය හෝ GPS ස්ථානය තෝරන්න.',
    'தொடர ஊர் அல்லது GPS இடத்தைத் தேர்ந்தெடுக்கவும்.',
  ])}
</Text>
            )}
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: !fieldReady }}
              disabled={!fieldReady} onPress={() => { setConsent(false); setVisitStage('schedule'); }}
              style={[s.button, !fieldReady && s.disabled]}>
              <Text style={s.buttonText}>{tr(['Choose a date', 'දිනය තෝරන්න', 'தேதியைத் தேர்ந்தெடுங்கள்'])}</Text>
              <Ionicons name="arrow-forward" color="#FFFFFF" size={21} />
            </Pressable>
            </>
            ) : (
            <>
            <View style={s.card}>
              {heading(tr(['Your field', 'ඔබේ කුඹුර', 'உங்கள் வயல்']), 'location-outline')}
              <Text style={s.label}>{town}</Text>
              <Text style={s.small}>
  {location.pin
    ? tr([
        'GPS location confirmed',
        'GPS ස්ථානය තහවුරු කර ඇත',
        'GPS இடம் உறுதிப்படுத்தப்பட்டது',
      ])
    : tr([
        'Exact field location pending',
        'කුඹුරේ නිවැරදි ස්ථානය තහවුරු කිරීමට ඇත',
        'சரியான வயல் இடம் உறுதிப்படுத்தப்பட வேண்டும்',
      ])}
</Text>
              <Pressable accessibilityRole="button" disabled={sending} onPress={() => setVisitStage('details')}>
                <Text style={s.link}>{t('change')}</Text>
              </Pressable>
            </View>
            {/* APPOINTMENT PREFERENCES */}

            <View style={s.card}>

              {heading(

                t('date'),

                'calendar-outline',

              )}

              <Text style={s.small}>{tr(['Choose your preferred day. Availability will be confirmed later.', 'කැමති දිනය තෝරන්න. ලබාගත හැකි බව පසුව තහවුරු කරනු ඇත.', 'விரும்பும் நாளைத் தேர்ந்தெடுக்கவும். கிடைக்கும் நேரம் பின்னர் உறுதிப்படுத்தப்படும்.'])}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9 }}>
                {dates.map(v => {
                  const d = new Date(v + 'T00:00:00');
                  const selected = v === date;
                  return (
                    <Pressable key={v} accessibilityRole="button" accessibilityLabel={v}
                      accessibilityState={{ selected, disabled: sending }} disabled={sending}
                      onPress={() => { setDate(v); setConsent(false); }}
                      style={[s.dayTile, { backgroundColor: selected ? C.header : C.background, borderColor: selected ? C.header : C.border }]}>
                      <Text style={{ color: selected ? C.onHeader : C.textSecondary, fontSize: 12 }}>{d.toLocaleDateString(language, { weekday: 'short' })}</Text>
                      <Text style={{ color: selected ? C.onHeader : C.text, fontSize: 23, fontWeight: '800' }}>{d.getDate()}</Text>
                      <Text style={{ color: selected ? C.onHeader : C.textSecondary, fontSize: 12 }}>{d.toLocaleDateString(language, { month: 'short' })}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <TextInput

                editable={!sending}

                value={date}

                onChangeText={v => { setDate(v); setConsent(false); }}

                style={s.input}

                placeholder={
                  t('otherDate')
                }

                placeholderTextColor={
                  C.textSecondary
                }

                maxLength={10}

              />

              <Text style={s.label}>

                {t('time')}

              </Text>

              <View style={s.chips}>

                {(
                  [
                    'morning',
                    'afternoon',
                  ] as const
                ).map(v =>

                  choose(

                    t(v),

                    time === v,

                    () => { setTime(v); setConsent(false); },

                  ),

                )}

              </View>

            </View>

            {/* SERVICE INFORMATION */}

            <View style={s.card}>

              {heading(

                t('feeTitle'),

                'information-circle-outline',

              )}

              {type && feeBadge(type)}

              <Text style={s.small}>

                {t('fieldFeeHelp')}

              </Text>

              <View style={s.divider} />

              {/* SHARING CONSENT */}

              <Pressable

                disabled={sending}

                onPress={() =>

                  setConsent(v => !v)

                }

                accessibilityRole="checkbox"

                accessibilityState={{
                  checked: consent,
                }}

                style={s.row}

              >

                <Ionicons

                  name={

                    consent

                      ? 'checkbox'

                      : 'square-outline'

                  }

                  color={C.primary}

                  size={25}

                />

                <Text

                  style={[

                    s.small,

                    {
                      flex: 1,
                    },

                  ]}

                >

                  {t('consent')}

                </Text>

              </Pressable>

              {(report || photoUris.length > 0) && (

                <Text style={s.small}>

                  {tr(['I agree to share the selected photos and any attached assessment with the selected specialist.', 'තෝරාගත් ඡායාරූප සහ අමුණා ඇති ඇගයීම තෝරාගත් විශේෂඥයා සමඟ බෙදාගැනීමට එකඟ වෙමි.', 'தேர்ந்த படங்களையும் இணைக்கப்பட்ட மதிப்பீட்டையும் தேர்ந்த நிபுணருடன் பகிர ஒப்புக்கொள்கிறேன்.'])}

                </Text>

              )}

            </View>

            {/* BACKEND CONNECTION STATUS */}

            {!onRequestVisit && (

              <View style={s.notice}>

                <Ionicons

                  name="information-circle-outline"

                  size={23}

                  color={C.warning}

                />

                <Text

                  style={[

                    s.small,

                    {
                      flex: 1,
                    },

                  ]}

                >

                  {t('offline')}

                </Text>

              </View>

            )}

            {demoBooking ? (
              <Text style={s.small}>{tr(['Demo only: review the form without creating an appointment.', 'ආදර්ශය පමණි: හමුවක් නොසාදා පෝරමය පරීක්ෂා කරන්න.', 'மாதிரி மட்டுமே: முன்பதிவு உருவாக்காமல் படிவத்தைப் பாருங்கள்.'])}</Text>
            ) : status !== 'signedIn' ? (
              <Text style={s.small}>{t('signInHelp')}</Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={sending || status === 'loading' || (demoBooking ? !valid : status === 'signedIn' && (!valid || !onRequestVisit))}
              onPress={demoBooking || status === 'signedIn' ? submit : () => router.push('/login')}
              style={[s.button, (sending || status === 'loading' || (demoBooking ? !valid : status === 'signedIn' && (!valid || !onRequestVisit))) && s.disabled]}
            >
              {sending ? <ActivityIndicator color="#FFFFFF" /> :
                <Ionicons name={demoBooking || status === 'signedIn' ? 'calendar-outline' : 'lock-closed-outline'} size={21} color="#FFFFFF" />}
              <Text style={s.buttonText}>
                {demoBooking ? tr(['Review demo request', 'ආදර්ශ ඉල්ලීම පරීක්ෂා කරන්න', 'மாதிரி கோரிக்கையைப் பாருங்கள்']) :
                  t(status === 'signedIn' ? 'submit' : 'signIn')}
              </Text>
            </Pressable>
            </>
            )}


          </>

        )}

      </ScrollView>

    </SafeAreaView>

  );
}

// ==========================================
// DYNAMIC THEME STYLES
// ==========================================

const styles = (C: ThemeColors) =>

  StyleSheet.create({
    wizardSteps: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 12, gap: 6, backgroundColor: C.background, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.border },
    wizardStep: { flex: 1, alignItems: 'center', gap: 6 },
    stepCircle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
    stepLabel: { fontSize: 12, lineHeight: 17, textAlign: 'center' },
    dayTile: { minWidth: 70, borderWidth: 1, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 8, gap: 5, alignItems: 'center' },


    screen: {

      flex: 1,

      backgroundColor:
        C.background,
    },

    header: {

      flexDirection: 'row',

      alignItems: 'center',

      gap: 10,

      paddingHorizontal: 12,

      paddingVertical: 10,

      borderBottomWidth: 1,

      borderColor: C.border,
    },

    back: {

      width: 42,

      height: 42,

      borderRadius: 13,

      backgroundColor:
        C.primaryLight,

      alignItems: 'center',

      justifyContent: 'center',
    },

    title: {

      fontSize: 21,

      fontWeight: '800',

      color: C.text,
    },

    progress: {

      flexDirection: 'row',

      gap: 5,

      paddingHorizontal: 12,

      paddingTop: 10,
    },

    segment: {

      height: 4,

      flex: 1,

      borderRadius: 3,

      backgroundColor: C.border,
    },

    content: {

      padding: 12,

      paddingBottom: 32,

      gap: 13,
    },

    intro: {

      fontSize: 23,

      fontWeight: '800',

      color: C.text,
    },

    small: {

      fontSize: 13,

      lineHeight: 20,

      color: C.textSecondary,
    },

    heading: {

      flex: 1,

      fontSize: 17,

      fontWeight: '800',

      color: C.text,
    },

    label: {

      fontSize: 14,

      fontWeight: '700',

      color: C.text,
    },

    options: {

      gap: 13,
    },

    mode: {

      borderWidth: 2,

      borderColor: C.border,

      borderRadius: 19,

      overflow: 'hidden',

      backgroundColor: C.surface,
    },

    selectedMode: {

      borderColor: C.primary,
    },

    cover: {

      width: '100%',

      height: 145,

      backgroundColor:
        C.primaryLight,
    },

    modeBody: {

      padding: 13,

      gap: 10,
    },

    modeTitle: {

      flex: 1,

      color: C.text,

      fontSize: 17,

      fontWeight: '800',
    },

    row: {

      flexDirection: 'row',

      gap: 9,

      alignItems: 'center',
    },

    icon: {

      width: 40,

      height: 40,

      borderRadius: 12,

      alignItems: 'center',

      justifyContent: 'center',

      backgroundColor:
        C.primaryLight,
    },

    tag: {

      minHeight: 30,

      alignSelf: 'flex-start',

      maxWidth: '100%',

      borderRadius: 10,

      backgroundColor:
        C.primaryLight,

      paddingHorizontal: 10,

      paddingVertical: 6,

      flexDirection: 'row',

      alignItems: 'center',

      gap: 6,
    },

    tagText: {

      fontSize: 12,

      fontWeight: '700',

      color: C.primary,

      flexShrink: 1,
    },

    feeBadge: {

      alignSelf: 'flex-start',

      flexDirection: 'row',

      alignItems: 'center',

      gap: 7,

      borderRadius: 10,

      paddingHorizontal: 12,

      paddingVertical: 8,

      maxWidth: '100%',
    },

    feeText: {

      fontSize: 13,

      fontWeight: '800',

      flexShrink: 1,
    },

    notice: {

      flexDirection: 'row',

      alignItems: 'flex-start',

      gap: 10,

      backgroundColor: C.surface,

      borderColor: C.border,

      borderWidth: 1,

      borderRadius: 14,

      padding: 13,
    },

    card: {

      backgroundColor: C.surface,

      borderWidth: 1,

      borderColor: C.border,

      borderRadius: 18,

      padding: 14,

      gap: 12,
    },

    thumb: {

      width: 62,

      height: 56,

      borderRadius: 10,
    },

    link: {

      color: C.primary,

      fontSize: 13,

      fontWeight: '700',
    },

    active: {

      borderColor: C.primary,

      backgroundColor:
        C.primaryLight,
    },

    input: {

      minHeight: 48,

      borderColor: C.border,

      borderWidth: 1,

      borderRadius: 12,

      padding: 12,

      color: C.text,

      backgroundColor:
        C.background,

      fontSize: 15,
    },

    chips: {

      flexDirection: 'row',

      flexWrap: 'wrap',

      gap: 7,
    },

    chip: {

      minHeight: 42,

      justifyContent: 'center',

      borderRadius: 11,

      borderWidth: 1,

      borderColor: C.border,

      padding: 10,
    },

    divider: {

      height: 1,

      backgroundColor: C.border,
    },

    button: {

      minHeight: 52,

      backgroundColor: '#176B42',

      borderRadius: 15,

      padding: 13,

      flexDirection: 'row',

      alignItems: 'center',

      justifyContent: 'center',

      gap: 8,
    },

    buttonText: {

      fontSize: 15,

      fontWeight: '800',

      color: '#FFFFFF',

      flexShrink: 1,

      textAlign: 'center',
    },

    disabled: {

      opacity: 0.5,
    },

  });
