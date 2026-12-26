import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import FieldBoundaryMap from '@/components/government/FieldBoundaryMap';
import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import { distanceMeters, isFieldPoint, MAX_POINTS, measureBoundary, type FieldPoint, type BoundaryMeasurement, type MeasurementMethod } from '@/utils/fieldBoundary';

type Copy = readonly [string, string, string];
type IconName = keyof typeof Ionicons.glyphMap;
type Phase = 'idle' | 'starting' | 'recording' | 'finished';
type Props = {
  initialCenter?: FieldPoint | null;
  initialMeasurement?: BoundaryMeasurement | null;
  onClose: () => void;
  onConfirm: (measurement: BoundaryMeasurement) => void;
};
const MAX_GPS_ACCURACY = 10; // metres; a UI filter, not a survey accuracy guarantee
const MIN_SPACING = 3;
const FINISH_DISTANCE = 12;

const T = {
  title: ['Measure my paddy field', 'මගේ කුඹුර මැනීම', 'எனது வயலை அளவிடுதல்'],
  back: ['Close measurement', 'මැනීම වසන්න', 'அளவீட்டை மூடு'],
  map: ['Select on map', 'සිතියමෙන් තෝරන්න', 'வரைபடத்தில் தேர்வு'],
  gps: ['Walk around field', 'කුඹුර වටා ඇවිදින්න', 'வயலைச் சுற்றி நடக்கவும்'],
  nearTitle: ['Stand near your paddy field', 'ඔබේ කුඹුර අසලට යන්න', 'உங்கள் வயலுக்கு அருகில் செல்லுங்கள்'],
  nearHelp: ['Stand safely at the field edge. Turn on phone location and allow precise location. Tap the GPS button to zoom straight to your area.', 'කුඹුරේ මායිම අසල ආරක්ෂිතව සිටින්න. දුරකථනයේ ස්ථාන සේවාව සක්‍රීය කර නිවැරදි ස්ථානයට අවසර දෙන්න. GPS බොත්තම ඔබා ඔබේ ප්‍රදේශය විශාල කර බලන්න.', 'வயல் எல்லைக்கு அருகில் பாதுகாப்பாக நிற்கவும். தொலைபேசி இருப்பிடத்தை இயக்கி துல்லிய இருப்பிடத்தை அனுமதிக்கவும். GPS பொத்தானைத் தொட்டு உங்கள் பகுதிக்குச் செல்லுங்கள்.'],
  mapHelp: ['Find your field near the blue GPS marker. Pinch to zoom if needed, then tap each corner in order around the boundary. Use at least three points; do not tap the first point again.', 'නිල් GPS ලකුණ අසල ඔබේ කුඹුර සොයන්න. අවශ්‍ය නම් විශාල කර කුඹුරේ මායිමේ කොන් පිළිවෙළින් ඔබන්න. ලක්ෂ්‍ය තුනක් වත් යොදන්න; පළමු ලක්ෂ්‍යය නැවත ඔබන්න එපා.', 'நீல GPS குறிக்கு அருகில் உங்கள் வயலைக் கண்டறியவும். தேவைப்பட்டால் பெரிதாக்கி எல்லை மூலைகளை வரிசையாகத் தொடுங்கள். குறைந்தது மூன்று புள்ளிகள் தேவை; முதல் புள்ளியை மீண்டும் தொட வேண்டாம்.'],
  manualMapHelp: ['Zoom in to find your field and tap its boundary corners in order. Use at least three points.', 'ඔබේ කුඹුර විශාල කර සොයා මායිම් කොන් පිළිවෙළින් ඔබන්න. ලක්ෂ්‍ය තුනක් වත් යොදන්න.', 'வயலைப் பெரிதாக்கி எல்லை மூலைகளை வரிசையாகத் தொடுங்கள். குறைந்தது மூன்று புள்ளிகள் தேவை.'],
  locateField: ['Locate my field with GPS', 'GPS මඟින් මගේ කුඹුර සොයන්න', 'GPS மூலம் எனது வயலைக் கண்டறியவும்'],
  recenter: ['Find my location again', 'මගේ ස්ථානය නැවත සොයන්න', 'எனது இருப்பிடத்தை மீண்டும் கண்டறியவும்'],
  manualMap: ['Find field manually on map', 'සිතියමෙන් අතින් කුඹුර සොයන්න', 'வரைபடத்தில் வயலைக் கைமுறையாக தேடவும்'],
  currentFix: ['GPS location found', 'GPS ස්ථානය හමු විය', 'GPS இருப்பிடம் கிடைத்தது'],
  priorFix: ['Previously selected field location', 'පෙර තෝරාගත් කුඹුරු ස්ථානය', 'முன்பு தேர்ந்தெடுத்த வயல் இடம்'],
  mapAccuracy: ['Reported location accuracy', 'වාර්තා කළ ස්ථාන නිරවද්‍යතාව', 'தெரிவித்த இருப்பிடத் துல்லியம்'],
  weakFix: ['GPS is approximate. It may not point to the correct field. Enable precise location, wait in an open spot, then try again or identify the boundary manually.', 'GPS ස්ථානය ආසන්න අගයකි. නිවැරදි කුඹුර නොපෙන්විය හැක. නිවැරදි ස්ථානය සක්‍රීය කර විවෘත ස්ථානයක සිට නැවත උත්සාහ කරන්න හෝ මායිම අතින් තෝරන්න.', 'GPS இருப்பிடம் தோராயமானது. சரியான வயலைக் காட்டாமல் இருக்கலாம். துல்லிய இருப்பிடத்தை இயக்கி திறந்த இடத்தில் காத்திருந்து மீண்டும் முயலவும் அல்லது எல்லையை கைமுறையாகத் தேர்வு செய்யவும்.'],
  noFixAccuracy: ['Location accuracy is unavailable. Check the visible field boundary yourself.', 'ස්ථාන නිරවද්‍යතාව නොදනී. පෙනෙන කුඹුරු මායිම ඔබම පරීක්ෂා කරන්න.', 'இருப்பிடத் துல்லியம் கிடைக்கவில்லை. தெரியும் வயல் எல்லையை நீங்களே சரிபார்க்கவும்.'],
  gpsTimeout: ['GPS is taking too long. Move to an open spot and try again, or find the field manually.', 'GPS සඳහා වැඩි කාලයක් ගත වේ. විවෘත ස්ථානයකට ගොස් නැවත උත්සාහ කරන්න හෝ කුඹුර අතින් සොයන්න.', 'GPS அதிக நேரம் எடுக்கிறது. திறந்த இடத்திற்குச் சென்று மீண்டும் முயலவும் அல்லது வயலைக் கைமுறையாகத் தேடவும்.'],
  markerHelp: ['The blue marker is an approximate position, not the field boundary.', 'නිල් ලකුණ ආසන්න ස්ථානයකි; කුඹුරු මායිම නොවේ.', 'நீல குறி தோராயமான இடம் மட்டுமே; வயல் எல்லை அல்ல.'],
  gpsHelp: ['Stand at the field edge, start recording, walk safely around the boundary and return close to your starting point. Keep the app open.', 'කුඹුරේ මායිමේ සිට පටිගත කිරීම අරඹා, ආරක්ෂිතව වටා ඇවිද ආරම්භක ස්ථානයට ළඟාවන්න. යෙදුම විවෘතව තබන්න.', 'வயல் எல்லையில் பதிவு தொடங்கி பாதுகாப்பாக எல்லையைச் சுற்றி தொடக்க இடத்திற்கு அருகில் திரும்புங்கள். செயலியைத் திறந்தே வைத்திருங்கள்.'],
  warning: ['Preliminary estimate only. The officer must verify the boundary and cultivated area. Do not enter unsafe or restricted land.', 'ආරම්භක ඇස්තමේන්තුවක් පමණි. මායිම හා වගා වපසරිය නිලධාරියා තහවුරු කළ යුතුය. අනතුරුදායක හෝ තහනම් ඉඩම්වලට නොයන්න.', 'ஆரம்ப மதிப்பீடு மட்டுமே. எல்லையையும் பயிரிடும் பரப்பையும் அதிகாரி சரிபார்க்க வேண்டும். ஆபத்தான அல்லது தடைசெய்யப்பட்ட நிலத்திற்குச் செல்ல வேண்டாம்.'],
  locate: ['Find my current position', 'මගේ වත්මන් ස්ථානය සොයන්න', 'எனது தற்போதைய இடத்தைக் கண்டறியவும்'],
  locating: ['Finding position…', 'ස්ථානය සොයමින්…', 'இடம் தேடப்படுகிறது…'],
  denied: ['Location permission is unavailable. Use map selection or return to manual area entry.', 'ස්ථාන අවසරය ලබාගත නොහැක. සිතියම හෝ අතින් වපසරිය ඇතුළත් කිරීම භාවිත කරන්න.', 'இருப்பிட அனுமதி இல்லை. வரைபடத்தைப் பயன்படுத்தவும் அல்லது பரப்பை கைமுறையாக உள்ளிடவும்.'],
  unavailable: ['Could not obtain a location. Check that GPS is enabled and try again.', 'ස්ථානය ලබාගත නොහැක. GPS සක්‍රීය කර නැවත උත්සාහ කරන්න.', 'இருப்பிடம் கிடைக்கவில்லை. GPS இயக்கப்பட்டுள்ளதா எனச் சரிபார்த்து மீண்டும் முயலவும்.'],
  web: ['Satellite selection is available in the Android/iOS app. Use GPS if your browser supports it, or enter an estimate manually.', 'චන්ද්‍රිකා සිතියම Android/iOS යෙදුමේ ඇත. බ්‍රවුසරය සහාය දේ නම් GPS හෝ අතින් ඇස්තමේන්තුව භාවිත කරන්න.', 'செயற்கைக்கோள் வரைபடம் Android/iOS செயலியில் உள்ளது. உலாவி ஆதரித்தால் GPS அல்லது கைமுறை மதிப்பீட்டைப் பயன்படுத்தவும்.'],
  start: ['Start GPS recording', 'GPS පටිගත කිරීම අරඹන්න', 'GPS பதிவைத் தொடங்கு'],
  starting: ['Starting GPS…', 'GPS අරඹමින්…', 'GPS தொடங்குகிறது…'],
  finish: ['Finish walking', 'ඇවිදීම අවසන් කරන්න', 'நடப்பதை முடிக்கவும்'],
  recording: ['Recording boundary — keep walking safely', 'මායිම පටිගත කෙරේ — ආරක්ෂිතව ඇවිදින්න', 'எல்லை பதிவாகிறது — பாதுகாப்பாக நடக்கவும்'],
  points: ['Recorded points', 'ලක්ෂ්‍ය ගණන', 'பதிவான புள்ளிகள்'],
  accuracy: ['Current GPS reported accuracy', 'GPS වාර්තා කළ නිරවද්‍යතාව', 'GPS தெரிவித்த துல்லியம்'],
  accuracyFilter: ['Only GPS readings reporting 10 m accuracy or better are accepted. This does not guarantee the accuracy of the area.', 'මීටර් 10 හෝ ඊට වඩා හොඳ නිරවද්‍යතාවක් වාර්තා කරන GPS දත්ත පමණක් ගනී. මෙය වපසරියේ නිරවද්‍යතාව සහතික නොකරයි.', '10 மீ அல்லது அதற்கு மேம்பட்ட துல்லியத்தைத் தெரிவிக்கும் GPS அளவுகள் மட்டுமே ஏற்கப்படும். இது பரப்புத் துல்லியத்தை உறுதிசெய்யாது.'],
  waiting: ['Waiting for a usable GPS reading', 'සුදුසු GPS දත්තක් බලාපොරොත්තුවෙන්', 'பயன்படுத்தக்கூடிய GPS அளவுக்காக காத்திருக்கிறது'],
  poor: ['GPS reading too inaccurate — point not recorded', 'GPS දත්ත නිරවද්‍ය නැත — ලක්ෂ්‍යය සටහන් කර නැත', 'GPS துல்லியம் குறைவு — புள்ளி பதிவு செய்யப்படவில்லை'],
  remaining: ['Distance back to start', 'ආරම්භයට ඇති දුර', 'தொடக்க இடத்திற்கான தூரம்'],
  notClosed: ['Return within 12 m of the starting point, then finish. If the path is incomplete, start a new measurement.', 'ආරම්භක ස්ථානයට මීටර් 12ක් තුළට පැමිණ අවසන් කරන්න. මාර්ගය අසම්පූර්ණ නම් නැවත මැනීම අරඹන්න.', 'தொடக்க இடத்திலிருந்து 12 மீக்குள் திரும்பிய பின் முடிக்கவும். பாதை முழுமையற்றால் மீண்டும் அளவிடவும்.'],
  interrupted: ['Recording stopped because the app was left or interrupted. Restart to measure a complete boundary.', 'යෙදුමෙන් ඉවත් වූ හෝ බාධා වූ නිසා පටිගත කිරීම නතර විය. සම්පූර්ණ මායිම මැනීමට නැවත අරඹන්න.', 'செயலியிலிருந்து வெளியேறியதால் அல்லது இடையூறால் பதிவு நிறுத்தப்பட்டது. முழு எல்லையை அளவிட மீண்டும் தொடங்கவும்.'],
  limit: ['Point limit reached. Clear and restart, or use the map.', 'ලක්ෂ්‍ය සීමාවට පැමිණ ඇත. නැවත අරඹන්න හෝ සිතියම භාවිත කරන්න.', 'புள்ளி வரம்பு எட்டியது. மீண்டும் தொடங்கவும் அல்லது வரைபடத்தைப் பயன்படுத்தவும்.'],
  undo: ['Undo point', 'අවසන් ලක්ෂ්‍යය ඉවත් කරන්න', 'கடைசிப் புள்ளியை நீக்கு'],
  clear: ['Clear boundary', 'මායිම මකන්න', 'எல்லையை அழிக்கவும்'],
  estimate: ['Calculated estimate', 'ගණනය කළ ඇස්තමේන්තුව', 'கணக்கிடப்பட்ட மதிப்பீடு'],
  acres: ['Acres', 'අක්කර', 'ஏக்கர்'],
  hectares: ['Hectares', 'හෙක්ටයාර', 'ஹெக்டேர்'],
  confirm: ['Review and confirm boundary', 'මායිම පරීක්ෂා කර තහවුරු කරන්න', 'எல்லையை மீளாய்வு செய்து உறுதிப்படுத்தவும்'],
  pointAdded: ['Boundary point added successfully', 'මායිම් ලක්ෂ්‍යය සාර්ථකව එක් කළා', 'எல்லைப் புள்ளி வெற்றிகரமாக சேர்க்கப்பட்டது'],
  pointRemoved: ['Last point removed', 'අවසන් ලක්ෂ්‍යය ඉවත් කළා', 'கடைசிப் புள்ளி நீக்கப்பட்டது'],
  pointsCleared: ['Boundary cleared — select new points', 'මායිම ඉවත් කළා — නව ලක්ෂ්‍ය තෝරන්න', 'எல்லை அழிக்கப்பட்டது — புதிய புள்ளிகளைத் தேர்ந்தெடுக்கவும்'],
  boundaryReady: ['Boundary ready! Review the calculated area.', 'මායිම සූදානම්! ගණනය කළ වපසරිය පරීක්ෂා කරන්න.', 'எல்லை தயார்! கணக்கிடப்பட்ட பரப்பை மீளாய்வு செய்யுங்கள்.'],
  addMore: ['Keep selecting corners around your field.', 'කුඹුර වටා ඇති කොන් තෝරාගන්න.', 'வயலைச் சுற்றியுள்ள மூலைகளைத் தொடர்ந்து தேர்ந்தெடுக்கவும்.'],
  completed: ['Measurement calculated successfully', 'වපසරිය සාර්ථකව ගණනය කළා', 'பரப்பு வெற்றிகரமாக கணக்கிடப்பட்டது'],
  reviewTitle: ['Confirm your field measurement', 'ඔබේ කුඹුරු මැනීම තහවුරු කරන්න', 'உங்கள் வயல் அளவீட்டை உறுதிசெய்யவும்'],
  reviewBody: ['Check this estimated area before adding it to your registration.', 'ලියාපදිංචියට එක් කිරීමට පෙර මෙම ඇස්තමේන්තු වපසරිය පරීක්ෂා කරන්න.', 'பதிவில் சேர்ப்பதற்கு முன் இந்த மதிப்பிட்ட பரப்பைச் சரிபார்க்கவும்.'],
  ok: ['OK — use this area', 'හරි — මෙම වපසරිය භාවිත කරන්න', 'சரி — இந்தப் பரப்பைப் பயன்படுத்தவும்'],
  editBoundary: ['Back to measurement', 'මැනීමට ආපසු යන්න', 'அளவீட்டுக்குத் திரும்பவும்'],
  reviewWarning: ['This is a calculated estimate, not officer verification or government approval.', 'මෙය ගණනය කළ ඇස්තමේන්තුවක් පමණි; නිලධාරී තහවුරු කිරීමක් හෝ රාජ්‍ය අනුමැතියක් නොවේ.', 'இது கணக்கிடப்பட்ட மதிப்பீடு மட்டுமே; அதிகாரி சரிபார்ப்போ அரச அங்கீகாரமோ அல்ல.'],
  manual: ['Return to manual area entry', 'අතින් වපසරිය ඇතුළත් කරන්න', 'பரப்பை கைமுறையாக உள்ளிடவும்'],
  few: ['Add at least three boundary points.', 'මායිම් ලක්ෂ්‍ය තුනක් වත් එක් කරන්න.', 'குறைந்தது மூன்று எல்லைப் புள்ளிகளைச் சேர்க்கவும்.'],
  invalid: ['Points are too close or invalid. Undo a point or restart.', 'ලක්ෂ්‍ය ඉතා ළඟ හෝ වලංගු නැත. ලක්ෂ්‍යයක් ඉවත් කරන්න හෝ නැවත අරඹන්න.', 'புள்ளிகள் மிக அருகில் அல்லது தவறானவை. நீக்கவும் அல்லது மீண்டும் தொடங்கவும்.'],
  crossed: ['Boundary lines cross. Undo the wrong point or measure again in order.', 'මායිම් රේඛා හරස් වේ. වැරදි ලක්ෂ්‍යය ඉවත් කරන්න හෝ නැවත පිළිවෙළින් මනින්න.', 'எல்லைக் கோடுகள் குறுக்கிடுகின்றன. தவறான புள்ளியை நீக்கவும் அல்லது வரிசையாக மீண்டும் அளவிடவும்.'],
  small: ['The measured shape is too small or flat. Check the boundary.', 'මැනූ හැඩය ඉතා කුඩා හෝ පැතලි වේ. මායිම පරීක්ෂා කරන්න.', 'அளவிட்ட வடிவம் மிகச் சிறியது அல்லது தட்டையானது. எல்லையைச் சரிபார்க்கவும்.'],
  wide: ['The boundary exceeds this local field measurement limit. Ask an officer to measure it.', 'මායිම දේශීය කුඹුරු මැනුම් සීමාව ඉක්මවයි. නිලධාරියෙකුගෙන් මැනීම ඉල්ලන්න.', 'எல்லை உள்ளூர் வயல் அளவீட்டு வரம்பை மீறுகிறது. அதிகாரியின் அளவீட்டைக் கோரவும்.'],
  private: ['Boundary points stay in this open registration form only. Map and location services may use platform providers; nothing is submitted to the government.', 'මායිම් ලක්ෂ්‍ය මෙම විවෘත ලියාපදිංචි පෝරමයේ පමණක් පවතී. සිතියම් හා ස්ථාන සේවා සැපයුම්කරුවන් භාවිත විය හැක. රජයට යොමු නොවේ.', 'எல்லைப் புள்ளிகள் திறந்த பதிவுப் படிவத்தில் மட்டுமே இருக்கும். வரைபடம் மற்றும் இருப்பிடச் சேவைகள் வழங்குநர்களைப் பயன்படுத்தலாம்; அரசுக்கு அனுப்பப்படாது.'],
} as const;

export default function FieldMeasurementScreen({ initialCenter = null, initialMeasurement = null, onClose, onConfirm }: Props) {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const tr = (copy: Copy) => copy[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C), [C]);
  const nativeMap = Platform.OS !== 'web';
  const [method, setMethod] = useState<MeasurementMethod>(initialMeasurement?.method ?? (nativeMap ? 'map' : 'gps'));
  const [points, setPoints] = useState<FieldPoint[]>(initialMeasurement?.points ?? []);
  const [center, setCenter] = useState<FieldPoint | null>(initialMeasurement?.points[0] ?? initialCenter ?? null);
  const [centerRequest, setCenterRequest] = useState(0);
  const [mapOpen, setMapOpen] = useState(Boolean(initialCenter || initialMeasurement?.points.length));
  const [locationPoint, setLocationPoint] = useState<FieldPoint | null>(initialCenter);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const [freshFix, setFreshFix] = useState(false);
  const [phase, setPhase] = useState<Phase>(initialMeasurement?.method === 'gps' ? 'finished' : 'idle');
  const [closed, setClosed] = useState(initialMeasurement?.method === 'gps');
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState<Copy | null>(null);
  const [pointFeedback, setPointFeedback] = useState<'added' | 'removed' | 'cleared' | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const acceptedRef = useRef(false);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [worst, setWorst] = useState<number | null>(initialMeasurement?.worstAccuracyMeters ?? null);
  const pointsRef = useRef(points);
  const worstRef = useRef(worst);
  const phaseRef = useRef<Phase>(phase);
  const sub = useRef<Location.LocationSubscription | null>(null);
  const session = useRef(0);
  const alive = useRef(true);
  const locatingRef = useRef(false);
  const warn = dark ? '#F5C981' : '#855719';
  const warnBg = dark ? '#3E3321' : '#FCF0D8';

  const updatePhase = useCallback((next: Phase) => { phaseRef.current = next; setPhase(next); }, []);
  const stopSubscription = useCallback(() => {
    session.current += 1;
    sub.current?.remove();
    sub.current = null;
  }, []);
  const updatePoints = (next: FieldPoint[]) => { pointsRef.current = next; setPoints(next); };

  useEffect(() => {
    alive.current = true;
    const listener = AppState.addEventListener('change', value => {
      if (value !== 'active' && phaseRef.current === 'recording') {
        stopSubscription();
        updatePhase('finished');
        setClosed(false);
        setMessage(T.interrupted);
      }
    });
    return () => { alive.current = false; stopSubscription(); listener.remove(); };
  }, [stopSubscription, updatePhase]);

  const live = phase === 'starting' || phase === 'recording';
  const calculation = useMemo(() => measureBoundary(points), [points]);
  const ready = calculation.ok && !live && !locating && (method === 'map' || closed);
  const distanceHome = points.length > 1 ? distanceMeters(points[0]!, points[points.length - 1]!) : null;

  function reset() {
    stopSubscription();
    updatePoints([]);
    worstRef.current = null;
    setWorst(null);
    setAccuracy(null);
    setClosed(false);
    setMessage(null);
    setPointFeedback(null);
    setReviewOpen(false);
    updatePhase('idle');
  }

  function choose(next: MeasurementMethod) {
    if (live || locatingRef.current || method === next || (next === 'map' && !nativeMap)) return;
    reset();
    setMethod(next);
  }

  function close() {
    stopSubscription();
    alive.current = false;
    onClose();
  }

  function tap(point: FieldPoint) {
    if (!nativeMap || method !== 'map' || live || locatingRef.current || !mapOpen || !isFieldPoint(point)) return;
    if (pointsRef.current.length >= 60) { setPointFeedback(null); setMessage(T.limit); return; }
    if (pointsRef.current.some(p => distanceMeters(p, point) < 0.5)) { setPointFeedback(null); setMessage(T.invalid); return; }
    setMessage(null);
    updatePoints([...pointsRef.current, point]);
    setPointFeedback('added');
  }

  async function findMe() {
    if (locatingRef.current || phaseRef.current === 'recording' || phaseRef.current === 'starting') return;
    locatingRef.current = true;
    setLocating(true);
    setMessage(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!alive.current) return;
      if (!permission.granted) { setMessage(T.denied); return; }
      // A slow device fix must not block the farmer indefinitely.
      let timer: ReturnType<typeof setTimeout> | undefined;
      let current: Location.LocationObject;
      try {
        current = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest }),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error('GPS_TIMEOUT')), 25000);
          }),
        ]);
      } finally {
        if (timer !== undefined) clearTimeout(timer);
      }
      if (!alive.current) return;
      const point = { latitude: current.coords.latitude, longitude: current.coords.longitude };
      if (!isFieldPoint(point)) { setMessage(T.unavailable); return; }
      const a = current.coords.accuracy;
      setLocationAccuracy(typeof a === 'number' && Number.isFinite(a) && a > 0 ? a : null);
      setLocationPoint(point);
      setFreshFix(true);
      setCenter(point);
      setCenterRequest(n => n + 1);
      setMapOpen(true);
    } catch (err) {
      if (alive.current) setMessage(err instanceof Error && err.message === 'GPS_TIMEOUT' ? T.gpsTimeout : T.unavailable);
    } finally {
      locatingRef.current = false;
      if (alive.current) setLocating(false);
    }
  }

  async function startGps() {
    if (phaseRef.current === 'starting' || phaseRef.current === 'recording' || locatingRef.current) return;
    reset();
    updatePhase('starting');
    const id = ++session.current;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!alive.current || id !== session.current) return;
      if (!permission.granted) { setMessage(T.denied); updatePhase('idle'); return; }
      updatePhase('recording');
      const subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Highest, timeInterval: 1500, distanceInterval: MIN_SPACING },
        reading => {
          if (!alive.current || id !== session.current) return;
          const current = reading.coords;
          const p = { latitude: current.latitude, longitude: current.longitude };
          const a = current.accuracy;
          setAccuracy(typeof a === 'number' && Number.isFinite(a) && a >= 0 ? a : null);
          if (!isFieldPoint(p) || typeof a !== 'number' || !Number.isFinite(a) || a <= 0 || a > MAX_GPS_ACCURACY) {
            setMessage(T.poor);
            return;
          }
          setMessage(null);
          const prev = pointsRef.current;
          if (prev.length && distanceMeters(prev[prev.length - 1]!, p) < MIN_SPACING) return;
          if (prev.length >= MAX_POINTS) {
            stopSubscription(); updatePhase('finished'); setClosed(false); setMessage(T.limit);
            return;
          }
          worstRef.current = Math.max(worstRef.current ?? 0, a);
          setWorst(worstRef.current);
          if (!prev.length) {
            setCenter(p);
            setCenterRequest(n => n + 1);
            setMapOpen(true);
          }
          updatePoints([...prev, p]);
        },
        () => {
          if (!alive.current || id !== session.current) return;
          stopSubscription(); updatePhase('finished'); setClosed(false); setMessage(T.unavailable);
        },
      );
      if (!alive.current || id !== session.current) subscription.remove();
      else sub.current = subscription;
    } catch {
      if (alive.current && id === session.current) {
        stopSubscription(); updatePhase('finished'); setClosed(false); setMessage(T.unavailable);
      }
    }
  }

  function finishGps() {
    if (phaseRef.current !== 'recording') return;
    const path = pointsRef.current;
    if (path.length < 4 || distanceMeters(path[0]!, path[path.length - 1]!) > FINISH_DISTANCE) {
      setMessage(T.notClosed);
      return;
    }
    stopSubscription();
    // Remove only a near-duplicate closing sample; the polygon is closed mathematically.
    if (distanceMeters(path[0]!, path[path.length - 1]!) < MIN_SPACING) updatePoints(path.slice(0, -1));
    setMessage(null);
    setClosed(true);
    updatePhase('finished');
  }

  function reviewMeasurement() {
    if (!ready || !calculation.ok) return;
    setReviewOpen(true);
  }

  function confirm() {
    if (!reviewOpen || !ready || !calculation.ok || acceptedRef.current) return;
    acceptedRef.current = true;
    stopSubscription();
    onConfirm({
      points: points.map(p => ({ ...p })),
      method, squareMeters: calculation.squareMeters, acres: calculation.acres,
      hectares: calculation.hectares,
      worstAccuracyMeters: method === 'gps' ? worst : null,
    });
  }

  function action(copy: Copy, icon: IconName, onPress: () => void, outline = false, disabled = false) {
    return (
      <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
        style={({ pressed }) => [s.button, outline && s.outline, (disabled || pressed) && { opacity: 0.5 }]}>
        <Ionicons name={icon} size={21} color={outline ? C.primary : C.onHeader} />
        <Text style={[s.buttonText, outline && { color: C.primary }]}>{tr(copy)}</Text>
      </Pressable>
    );
  }

  if (reviewOpen && ready && calculation.ok) {
    return (
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={s.screen}>
        <StatusBar style="light" />
        <View style={s.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr(T.editBoundary)}
            onPress={() => setReviewOpen(false)} style={s.back}>
            <Ionicons name="arrow-back" size={25} color="#FFF" />
          </Pressable>
          <Text style={s.title}>{tr(T.reviewTitle)}</Text>
          <Ionicons name="map-outline" size={25} color="#EAC879" />
        </View>
        <ScrollView style={{ flex: 1, backgroundColor: C.background }} contentContainerStyle={s.content}>
          <View style={s.reviewCard}>
            <View style={s.checkCircle}><Ionicons name="checkmark-circle" size={60} color={C.primary} /></View>
            <Text accessibilityRole="header" style={s.reviewTitle}>{tr(T.completed)}</Text>
            <Text style={[s.body, { textAlign: 'center' }]}>{tr(T.reviewBody)}</Text>
            <View style={s.methodTag}>
              <Ionicons name={method === 'map' ? 'map-outline' : 'footsteps-outline'} size={21} color={C.primary} />
              <Text style={s.heading}>{tr(T[method])}</Text>
            </View>
            <Text style={s.caption}>{tr(T.points)}: {points.length}</Text>
            <View style={s.options}>
              <View style={s.stat}><Text style={s.caption}>{tr(T.acres)}</Text><Text style={s.value}>{calculation.acres.toFixed(3)}</Text></View>
              <View style={s.stat}><Text style={s.caption}>{tr(T.hectares)}</Text><Text style={s.value}>{calculation.hectares.toFixed(4)}</Text></View>
            </View>
          </View>
          <View style={[s.notice, { backgroundColor: warnBg }]}>
            <Ionicons name="shield-checkmark-outline" size={24} color={warn} />
            <Text style={[s.noticeText, { color: warn }]}>{tr(T.reviewWarning)}</Text>
          </View>
        </ScrollView>
        <View style={s.footer}>
          {action(T.ok, 'checkmark-circle-outline', confirm)}
          {action(T.editBoundary, 'arrow-back-outline', () => setReviewOpen(false), true)}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={s.screen}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr(T.back)} onPress={close} style={s.back}><Ionicons name="arrow-back" size={25} color="#FFF" /></Pressable>
        <Text style={s.title}>{tr(T.title)}</Text>
        <Ionicons name="map-outline" color="#EAC879" size={25} />
      </View>
      <ScrollView style={{ flex: 1, backgroundColor: C.background }} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.options}>
          {(['map', 'gps'] as const).map(item => (
            <Pressable key={item} accessibilityRole="radio" accessibilityState={{ checked: method === item, disabled: live || locating || (item === 'map' && !nativeMap) }}
              disabled={live || locating || (item === 'map' && !nativeMap)} onPress={() => choose(item)}
              style={[s.option, method === item && { borderColor: C.primary, backgroundColor: C.primaryLight }, item === 'map' && !nativeMap && { opacity: 0.5 }]}>
              <Ionicons name={item === 'map' ? 'map-outline' : 'footsteps-outline'} size={29} color={C.primary} />
              <Text style={s.optionText}>{tr(T[item])}</Text>
              <Ionicons name={method === item ? 'checkmark-circle' : 'ellipse-outline'} size={19} color={C.primary} />
            </Pressable>
          ))}
        </View>
        {method === 'map' ? (
          <View style={s.card}>
            {!freshFix && (
              <View style={s.gpsIntro}>
                <View style={s.gpsIcon}><Ionicons name="locate-outline" size={34} color={C.primary} /></View>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={s.heading}>{tr(T.nearTitle)}</Text>
                  <Text style={s.body}>{tr(T.nearHelp)}</Text>
                </View>
              </View>
            )}
            {action(locating ? T.locating : freshFix ? T.recenter : T.locateField,
              'locate-outline', () => void findMe(), false, locating)}
            {locating && <ActivityIndicator color={C.primary} />}
            {!mapOpen && action(T.manualMap, 'map-outline', () => { setMapOpen(true); setMessage(null); }, true, locating)}
            {locationPoint && (
              <View style={s.fixCard}>
                <Ionicons name="location" size={23} color="#2479DD" />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={s.heading}>{tr(freshFix ? T.currentFix : T.priorFix)}</Text>
                  {freshFix && locationAccuracy !== null && <Text style={s.caption}>{tr(T.mapAccuracy)}: ±{Math.round(locationAccuracy)} m</Text>}
                  <Text style={s.caption}>{tr(T.markerHelp)}</Text>
                  {freshFix && (locationAccuracy === null || locationAccuracy > 25) && (
                    <Text style={[s.caption, { color: warn }]}>{tr(locationAccuracy === null ? T.noFixAccuracy : T.weakFix)}</Text>
                  )}
                </View>
              </View>
            )}
          </View>
        ) : <Text style={s.body}>{tr(T.gpsHelp)}</Text>}
        {(mapOpen || method === 'gps') && (
          <>
            {method === 'map' && <Text style={s.body}>{tr(locationPoint ? T.mapHelp : T.manualMapHelp)}</Text>}
            <FieldBoundaryMap points={points} center={center} centerRequest={centerRequest}
              locationPoint={method === 'map' ? locationPoint : null}
              locationAccuracy={method === 'map' ? locationAccuracy : null}
              locationLabel={tr(freshFix ? T.currentFix : T.priorFix)}
              editable={method === 'map' && !live && !locating} showPolygon={ready}
              onPoint={tap} unavailableLabel={tr(T.web)} />
          </>
        )}
        {method === 'map' && mapOpen && (
          <View accessibilityLiveRegion="polite" style={[s.notice, {
            backgroundColor: points.length >= 3 && !calculation.ok ? warnBg : C.primaryLight,
          }]}>
            <Ionicons name={points.length >= 3 && !calculation.ok ? 'alert-circle-outline' : points.length ? 'checkmark-circle' : 'information-circle-outline'}
              size={24} color={points.length >= 3 && !calculation.ok ? warn : C.primary} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[s.heading, { color: points.length >= 3 && !calculation.ok ? warn : C.text }]}>
                {points.length >= 3 && !calculation.ok ? tr(T.points) : pointFeedback ? tr(pointFeedback === 'added' ? T.pointAdded : pointFeedback === 'removed' ? T.pointRemoved : T.pointsCleared) : tr(T.points)}
                {' · '}{points.length}
              </Text>
              <Text style={s.body}>{points.length >= 3 && !calculation.ok ? tr(T[calculation.reason]) : ready ? tr(T.boundaryReady) : tr(T.addMore)}</Text>
            </View>
          </View>
        )}
        {(mapOpen || method === 'gps') && <View style={s.card}>
          {method === 'gps' && action(locating ? T.locating : T.locate, 'locate-outline', () => void findMe(), true, live || locating)}
          {method === 'gps' && locating && <ActivityIndicator color={C.primary} />}
          {method === 'gps' && <Text style={s.heading}>{tr(T.points)}: {points.length}</Text>}
          {method === 'map' ? (
            <View style={s.options}>
              <View style={{ flex: 1 }}>{action(T.undo, 'arrow-undo-outline', () => { updatePoints(pointsRef.current.slice(0, -1)); setMessage(null); setPointFeedback('removed'); }, true, !points.length)}</View>
              <View style={{ flex: 1 }}>{action(T.clear, 'trash-outline', () => { reset(); setPointFeedback('cleared'); }, true, !points.length)}</View>
            </View>
          ) : (
            <>
              {phase === 'recording' ? (
                <>
                  <View style={s.liveRow}><ActivityIndicator color={C.primary} /><Text style={[s.heading, { flex: 1 }]}>{tr(T.recording)}</Text></View>
                  <Text style={s.body}>{tr(T.accuracy)}: {accuracy === null ? tr(T.waiting) : '±' + Math.round(accuracy) + ' m'}</Text>
                  {distanceHome !== null && <Text style={s.body}>{tr(T.remaining)}: {Math.round(distanceHome)} m</Text>}
                  {action(T.finish, 'checkmark-circle-outline', finishGps)}
                  {action(T.clear, 'close-circle-outline', reset, true)}
                </>
              ) : (
                <>
                  {action(phase === 'starting' ? T.starting : T.start, 'footsteps-outline', () => void startGps(), false, phase === 'starting' || locating)}
                  {phase === 'starting' && action(T.clear, 'close-circle-outline', reset, true)}
                </>
              )}
              <Text style={s.caption}>{tr(T.accuracyFilter)}</Text>
            </>
          )}
        </View>}
        {message && <View style={[s.notice, { backgroundColor: warnBg }]}><Ionicons name="information-circle-outline" size={23} color={warn} /><Text style={[s.noticeText, { color: warn }]}>{tr(message)}</Text></View>}
        {ready && calculation.ok ? (
          <View style={s.card}>
            <Text style={s.heading}>{tr(T.estimate)}</Text>
            <View style={s.options}>
              <View style={s.stat}><Text style={s.caption}>{tr(T.acres)}</Text><Text style={s.value}>{calculation.acres.toFixed(3)}</Text></View>
              <View style={s.stat}><Text style={s.caption}>{tr(T.hectares)}</Text><Text style={s.value}>{calculation.hectares.toFixed(4)}</Text></View>
            </View>
            {method === 'gps' && worst !== null && <Text style={s.caption}>{tr(T.accuracyFilter)}</Text>}
          </View>
        ) : !live && method === 'gps' && closed && !calculation.ok ? (
          <Text style={s.body}>{tr(T[calculation.reason])}</Text>
        ) : null}
        <View style={[s.notice, { backgroundColor: warnBg }]}><Ionicons name="shield-checkmark-outline" size={24} color={warn} /><Text style={[s.noticeText, { color: warn }]}>{tr(T.warning)}</Text></View>
        <Text style={s.caption}>{tr(T.private)}</Text>
      </ScrollView>
      <View style={s.footer}>
        {action(T.confirm, 'checkmark-circle-outline', reviewMeasurement, false, !ready)}
        {action(T.manual, 'create-outline', close, true)}
      </View>
    </SafeAreaView>
  );
}

const styles = (C: ReturnType<typeof useAppTheme>['colors']) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#103D2B' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  back: { width: 44, height: 44, borderRadius: 15, backgroundColor: '#FFFFFF20', alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: '#FFF', fontSize: 20, lineHeight: 28, fontWeight: '800' },
  content: { padding: 15, paddingBottom: 20, gap: 13 },
  options: { flexDirection: 'row', gap: 10 },
  reviewCard: { backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 24, padding: 22, alignItems: 'center', gap: 15 },
  checkCircle: { width: 104, height: 104, borderRadius: 52, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' },
  reviewTitle: { color: C.text, fontSize: 24, lineHeight: 32, fontWeight: '800', textAlign: 'center' },
  methodTag: { backgroundColor: C.primaryLight, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12 },
  gpsIntro: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  gpsIcon: { width: 64, height: 64, borderRadius: 18, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' },
  fixCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 13, padding: 12, backgroundColor: C.background },
  option: { flex: 1, padding: 12, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.surface, borderRadius: 15, borderWidth: 1, borderColor: C.border },
  optionText: { color: C.text, fontSize: 14, lineHeight: 21, textAlign: 'center', fontWeight: '700' },
  body: { color: C.textSecondary, fontSize: 14, lineHeight: 22 },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 19 },
  heading: { color: C.text, fontSize: 16, lineHeight: 23, fontWeight: '800' },
  card: { borderRadius: 18, padding: 14, backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, gap: 11 },
  stat: { flex: 1, backgroundColor: C.background, padding: 12, borderRadius: 13, gap: 6 },
  value: { color: C.primary, fontSize: 24, lineHeight: 31, fontWeight: '800' },
  button: { minHeight: 50, backgroundColor: C.header, borderRadius: 12, padding: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  outline: { backgroundColor: C.surface, borderColor: C.border, borderWidth: 1 },
  buttonText: { color: C.onHeader, fontWeight: '700', fontSize: 13, lineHeight: 20, textAlign: 'center', flexShrink: 1 },
  notice: { borderRadius: 14, padding: 13, gap: 10, flexDirection: 'row', alignItems: 'flex-start' },
  noticeText: { flex: 1, fontSize: 13, lineHeight: 20, fontWeight: '600' },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  footer: { backgroundColor: C.background, borderTopWidth: 1, borderTopColor: C.border, padding: 12, gap: 8 },
});
