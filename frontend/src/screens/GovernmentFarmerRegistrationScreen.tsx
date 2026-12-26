import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, BackHandler, ImageBackground, KeyboardAvoidingView, Linking,
  Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DISTRICTS } from '@/constants/districts';
import FieldMeasurementScreen from '@/screens/FieldMeasurementScreen';
import type { BoundaryMeasurement } from '@/utils/fieldBoundary';
import { saveRegistrationPreview, submitDemoInspectionRequest } from '@/services/governmentRegistrationPreview';
import { getFieldLocationSuggestions, searchTowns, type FieldPin } from '@/services/locationService';
import { useAppTheme } from '@/context/ThemeContext';
import { useSession } from '@/context/SessionContext';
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
type Step = 1 | 2 | 3;
type Tenure = 'owner' | 'tenant' | 'other';

const T = {
  title: ['New farmer registration', 'නව ගොවි ලියාපදිංචිය', 'புதிய விவசாயி பதிவு'],
  back: ['Back', 'ආපසු', 'பின்'],
  close: ['Close', 'වසන්න', 'மூடு'],
  demo: ['FRONTEND PREVIEW — NOT SUBMITTED', 'ආදර්ශ තිරය — යොමු කර නැත', 'மாதிரி திரை — அனுப்பப்படவில்லை'],
  hero: ['Request official farmer registration', 'නිල ගොවි ලියාපදිංචිය ඉල්ලන්න', 'அரச விவசாயி பதிவைக் கோருங்கள்'],
  intro: ['Provide the field location for a future officer inspection. Registration is only confirmed after authorized review.', 'අනාගත නිලධාරී පරීක්ෂාව සඳහා කෙත්බිමේ ස්ථානය ලබාදෙන්න. නිල ලියාපදිංචිය තහවුරු වන්නේ අවසර ලත් සමාලෝචනයෙන් පසුවය.', 'எதிர்கால அதிகாரி பார்வைக்காக வயல் இடத்தை வழங்குங்கள். அங்கீகரிக்கப்பட்ட ஆய்வுக்குப் பின்னரே பதிவு உறுதியாகும்.'],
  steps: [
    ['Profile', 'පැතිකඩ', 'சுயவிவரம்'],
    ['Field', 'කුඹුර', 'வயல்'],
    ['Review', 'සමාලෝචනය', 'மீளாய்வு'],
  ],
  before: ['How registration will work', 'ලියාපදිංචිය සිදුවන ආකාරය', 'பதிவு நடைபெறும் முறை'],
  process1: ['Provide farming and field location details', 'ගොවි හා කෙත්බිම් ස්ථාන විස්තර ලබාදෙන්න', 'விவசாய மற்றும் வயல் இட விவரங்களை வழங்குங்கள்'],
  process2: ['Government office reviews the request and arranges an inspection if needed', 'රාජ්‍ය කාර්යාලය ඉල්ලීම සමාලෝචනය කර අවශ්‍ය නම් පරීක්ෂාවක් සකස් කරයි', 'அரச அலுவலகம் கோரிக்கையை ஆய்வு செய்து தேவைப்பட்டால் பார்வையை ஏற்பாடு செய்யும்'],
  process3: ['Officer confirms cultivation rights and the measured land area', 'නිලධාරියා වගා අයිතිය හා මනින ලද ඉඩම් ප්‍රමාණය තහවුරු කරයි', 'அதிகாரி பயிரிடும் உரிமை மற்றும் அளவிடப்பட்ட நிலப்பரப்பை உறுதிசெய்வார்'],
  process4: ['After approval, an official registered field can be used for subsidy requests', 'අනුමැතියෙන් පසු නිල ලියාපදිංචි කුඹුර සහනාධාර ඉල්ලීම් සඳහා භාවිත කළ හැක', 'ஒப்புதலுக்குப் பின் அதிகாரப்பூர்வ பதிவு செய்யப்பட்ட வயலை மானியக் கோரிக்கைகளுக்குப் பயன்படுத்தலாம்'],
  privacy: ['Preview only. Do not enter identity or bank account numbers. Saving stores only the estimated area, unit, measurement method, date and any demo request reference/status on this device. No data is submitted to the government.', 'ආදර්ශය පමණි. හැඳුනුම්පත් හෝ බැංකු ගිණුම් අංක ඇතුළත් නොකරන්න. සාරාංශය සුරැකීමෙන් වපසරිය, ඒකකය, මැනුම් ක්‍රමය, දිනය හා ආදර්ශ ඉල්ලීමේ යොමු අංකය සහ තත්ත්වය පමණක් උපාංගයේ සුරැකේ. රජයට දත්ත යොමු නොවේ.', 'மாதிரி மட்டும். அடையாள அல்லது வங்கிக் கணக்கு எண்களை உள்ளிட வேண்டாம். சுருக்கத்தைச் சேமிக்கும்போது மதிப்பிட்ட பரப்பு, அலகு, அளவீட்டு முறை, தேதி மற்றும் மாதிரிக் கோரிக்கை குறிப்பு/நிலை மட்டுமே சாதனத்தில் சேமிக்கப்படும். அரசுக்கு தரவு அனுப்பப்படாது.'],
  account: ['Real applications will require a verified farmer account and consent to share contact details with the responsible government office.', 'සැබෑ අයදුම්පත් සඳහා තහවුරු කළ ගොවි ගිණුමක් සහ අදාළ රාජ්‍ය කාර්යාලයට සම්බන්ධතා විස්තර ලබාදීමට එකඟතාව අවශ්‍ය වේ.', 'உண்மையான விண்ணப்பங்களுக்கு சரிபார்க்கப்பட்ட விவசாயி கணக்கும் பொறுப்பான அரச அலுவலகத்துடன் தொடர்பு விவரங்களைப் பகிர ஒப்புதலும் தேவைப்படும்.'],
  accountHeading: ['Review your Govi Saviya profile', 'ඔබේ ගොවි සවිය පැතිකඩ පරීක්ෂා කරන්න', 'உங்கள் கோவி சவிய சுயவிவரத்தைச் சரிபார்க்கவும்'],
  accountHint: ['These details come from your app account. They are not official government verification. Updating the app profile does not change the government land register.', 'මෙම විස්තර ඔබේ යෙදුම් ගිණුමෙන් ලබාගෙන ඇත. ඒවා නිල රාජ්‍ය තහවුරු කිරීමක් නොවේ. යෙදුම් පැතිකඩ වෙනස් කිරීමෙන් රාජ්‍ය ඉඩම් ලේඛනය වෙනස් නොවේ.', 'இந்த விவரங்கள் உங்கள் செயலிக் கணக்கிலிருந்து பெறப்படுகின்றன. இவை அரச சரிபார்ப்பு அல்ல. செயலிச் சுயவிவரத்தை மாற்றுவது அரச நிலப் பதிவை மாற்றாது.'],
  signInFirst: ['Create your farmer account first', 'පළමුව ඔබේ ගොවි ගිණුම සාදන්න', 'முதலில் உங்கள் விவசாயிக் கணக்கை உருவாக்குங்கள்'],
  existingAccount: ['Already have a Govi Saviya account?', 'දැනටමත් ගොවි සවිය ගිණුමක් තිබේද?', 'ஏற்கனவே கோவி சவிய கணக்கு உள்ளதா?'],
  signInHelp: ['Create your app account. After registration, review your saved details and prepare your government registration request. Creating an app account is not official government registration.', 'ඔබේ යෙදුම් ගිණුම සාදන්න. ඉන්පසු ඔබේ විස්තර පරීක්ෂා කර රාජ්‍ය ලියාපදිංචි ඉල්ලීම සූදානම් කරන්න. යෙදුම් ගිණුමක් සෑදීම නිල රාජ්‍ය ලියාපදිංචියක් නොවේ.', 'உங்கள் செயலிக் கணக்கை உருவாக்குங்கள். பின்னர் உங்கள் விவரங்களைச் சரிபார்த்து அரச பதிவுக் கோரிக்கையைத் தயாரிக்கவும். செயலிக் கணக்கை உருவாக்குவது அதிகாரப்பூர்வ அரச பதிவு அல்ல.'],
  login: ['Sign in', 'පිවිසෙන්න', 'உள்நுழைக'],
  register: ['Create Govi Saviya account', 'ගොවි සවිය ගිණුමක් සාදන්න', 'கோவி சவிய கணக்கை உருவாக்கவும்'],
  name: ['Full name', 'සම්පූර්ණ නම', 'முழுப் பெயர்'],
  contact: ['Account contact', 'ගිණුමේ සම්බන්ධතා විස්තර', 'கணக்கின் தொடர்பு விவரம்'],
  profileLocation: ['Location in app profile', 'යෙදුම් පැතිකඩෙහි ස්ථානය', 'செயலிச் சுயவிவரத்தின் இடம்'],
  profileDistrict: ['District in app profile', 'යෙදුම් පැතිකඩෙහි දිස්ත්‍රික්කය', 'செயலிச் சுயவிவர மாவட்டம்'],
  profileArea: ['Cultivation area in app profile', 'යෙදුම් පැතිකඩෙහි වගා වපසරිය', 'செயலிச் சுயவிவரத்தின் பயிரிடும் பரப்பளவு'],
  editProfile: ['Edit my app profile', 'මගේ යෙදුම් පැතිකඩ වෙනස් කරන්න', 'என் செயலிச் சுயவிவரத்தை திருத்தவும்'],
  confirmProfile: ['I have reviewed these details and they are correct to the best of my knowledge.', 'මෙම විස්තර පරීක්ෂා කළ අතර මා දන්නා පරිදි ඒවා නිවැරදියි.', 'இந்த விவரங்களைப் பரிசீலித்தேன்; எனக்குத் தெரிந்தவரை அவை சரியானவை.'],
  useProfileArea: ['Use profile area as an estimate for this field', 'මෙම කුඹුරේ ඇස්තමේන්තුව ලෙස පැතිකඩෙහි වපසරිය භාවිත කරන්න', 'இந்த வயலுக்கான மதிப்பீடாக சுயவிவர பரப்பளவைப் பயன்படுத்தவும்'],
  loadingProfile: ['Loading account details…', 'ගිණුම් විස්තර පූරණය වෙමින්…', 'கணக்கு விவரங்கள் ஏற்றப்படுகின்றன…'],
  missingProfile: ['Your account name or contact is missing. Refresh your profile or sign in again.', 'ඔබේ ගිණුමේ නම හෝ සම්බන්ධතා විස්තර නොමැත. පැතිකඩ නැවත පූරණය කරන්න හෝ නැවත පිවිසෙන්න.', 'உங்கள் கணக்கில் பெயர் அல்லது தொடர்பு விவரம் இல்லை. சுயவிவரத்தைப் புதுப்பிக்கவும் அல்லது மீண்டும் உள்நுழையவும்.'],
  accountFallback: ['Your farm profile is unavailable. Your signed-in account details are shown below. You can enter your field details manually for this preview.', 'ඔබේ ගොවි පැතිකඩ ලබාගත නොහැක. ඔබ පිවිසී ඇති ගිණුමේ විස්තර පහත දැක්වේ. මෙම ආදර්ශය සඳහා කුඹුරේ විස්තර ඔබට ඇතුළත් කළ හැක.', 'உங்கள் விவசாயச் சுயவிவரம் கிடைக்கவில்லை. உள்நுழைந்த கணக்கு விவரங்கள் கீழே காட்டப்படுகின்றன. இந்த மாதிரிக்கு வயல் விவரங்களை நீங்களே உள்ளிடலாம்.'],
  signOut: ['Sign out and use another account', 'ඉවත් වී වෙනත් ගිණුමකට පිවිසෙන්න', 'வெளியேறி வேறு கணக்கைப் பயன்படுத்தவும்'],
  signOutConfirm: ['Your unsaved registration preview will be cleared.', 'සුරැකී නොමැති ලියාපදිංචි ආදර්ශය ඉවත් වේ.', 'சேமிக்காத பதிவு மாதிரி அழிக்கப்படும்.'],
  signOutError: ['Could not sign out. Please try again.', 'ගිණුමෙන් ඉවත් විය නොහැක. නැවත උත්සාහ කරන්න.', 'வெளியேற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'],
  incompleteProfile: ['Please check that your name and contact are available in your account.', 'ඔබේ නම හා සම්බන්ධතා විස්තර ගිණුමේ තිබේදැයි පරීක්ෂා කරන්න.', 'உங்கள் பெயரும் தொடர்பு விவரமும் கணக்கில் உள்ளதா எனப் பாருங்கள்.'],
  refresh: ['Refresh farmer profile', 'ගොවි පැතිකඩ නැවත පූරණය කරන්න', 'விவசாயி சுயவிவரத்தைப் புதுப்பிக்கவும்'],
  refreshError: ['Unable to refresh your farmer profile. Please try again.', 'ගොවි පැතිකඩ නැවත පූරණය කළ නොහැක. නැවත උත්සාහ කරන්න.', 'விவசாயி சுயவிவரத்தைப் புதுப்பிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'],
  start: ['Start registration preview', 'ලියාපදිංචි ආදර්ශය ආරම්භ කරන්න', 'பதிவு மாதிரியைத் தொடங்கவும்'],
  district: ['Cultivation district', 'වගා දිස්ත්‍රික්කය', 'பயிரிடும் மாவட்டம்'],
  selectDistrict: ['Select district', 'දිස්ත්‍රික්කය තෝරන්න', 'மாவட்டத்தைத் தேர்ந்தெடுக்கவும்'],
  searchDistrict: ['Search district', 'දිස්ත්‍රික්කය සොයන්න', 'மாவட்டத்தைத் தேடுங்கள்'],
  noMatches: ['No matching districts', 'ගැළපෙන දිස්ත්‍රික්ක නැත', 'பொருந்தும் மாவட்டங்கள் இல்லை'],
  town: ['Field town or village', 'කුඹුර පිහිටි නගරය හෝ ගම', 'வயல் அமைந்த ஊர் அல்லது கிராமம்'],
  searchTown: ['Search or enter town / village', 'නගරය හෝ ගම සොයන්න / ඇතුළත් කරන්න', 'ஊர் அல்லது கிராமத்தைத் தேடவும் / உள்ளிடவும்'],
  townHelp: ['Select a suggestion or enter your village yourself. The starter list is not a complete directory.', 'යෝජනාවක් තෝරන්න හෝ ඔබේ ගම ඇතුළත් කරන්න. මූලික ලැයිස්තුව සම්පූර්ණ නාමාවලියක් නොවේ.', 'பரிந்துரையைத் தேர்ந்தெடுக்கவும் அல்லது உங்கள் கிராமத்தை உள்ளிடவும். தொடக்கப் பட்டியல் முழுமையானதல்ல.'],
  gps: ['Use GPS at my field', 'කුඹුරේ සිට GPS භාවිත කරන්න', 'வயலில் GPS பயன்படுத்தவும்'],
  gpsHelp: ['Optional. Use only while standing at the field. Device geocoding may use platform location services.', 'අනිවාර්ය නොවේ. කුඹුරේ සිටින විට පමණක් භාවිත කරන්න. ස්ථාන නාම සෙවීම සඳහා උපාංග සේවා භාවිත විය හැක.', 'விருப்பமானது. வயலில் இருக்கும்போது மட்டும் பயன்படுத்தவும். இடப்பெயர் தேடலுக்கு சாதன இருப்பிடச் சேவைகள் பயன்படுத்தப்படலாம்.'],
  finding: ['Finding field location…', 'කුඹුරේ ස්ථානය සොයමින්…', 'வயல் இடத்தைத் தேடுகிறது…'],
  confirmPin: ['Confirm this GPS position', 'මෙම GPS ස්ථානය තහවුරු කරන්න', 'இந்த GPS இடத்தை உறுதிப்படுத்தவும்'],
  candidate: ['GPS position found', 'GPS ස්ථානය හමු විය', 'GPS இடம் கிடைத்தது'],
  pin: ['Applicant-confirmed GPS', 'අයදුම්කරු තහවුරු කළ GPS', 'விண்ணப்பதாரர் உறுதிசெய்த GPS'],
  remove: ['Remove GPS position', 'GPS ස්ථානය ඉවත් කරන්න', 'GPS இடத்தை அகற்று'],
  noGps: ['Not provided — officer must confirm location', 'ලබාදී නැත — නිලධාරියා තහවුරු කළ යුතුය', 'வழங்கப்படவில்லை — அதிகாரி இடத்தை உறுதிப்படுத்த வேண்டும்'],
  unavailable: ['GPS is unavailable or permission was denied. You can still enter the village manually.', 'GPS ලබාගත නොහැක හෝ අවසරය ප්‍රතික්ෂේප විය. ඔබට ගම ඇතුළත් කළ හැක.', 'GPS கிடைக்கவில்லை அல்லது அனுமதி மறுக்கப்பட்டது. கிராமத்தை உள்ளிடலாம்.'],
  accuracy: ['Reported accuracy', 'ඇස්තමේන්තුගත නිරවද්‍යතාව', 'மதிப்பிடப்பட்ட துல்லியம்'],
  notBoundary: ['A GPS point does not verify the field boundary or land area.', 'GPS ලක්ෂ්‍යයක් ඉඩම් මායිම හෝ වපසරිය තහවුරු නොකරයි.', 'GPS புள்ளி நில எல்லை அல்லது பரப்பளவை உறுதிப்படுத்தாது.'],
  tenure: ['How do you cultivate this field?', 'මෙම කුඹුර ඔබ වගා කරන්නේ කෙසේද?', 'இந்த வயலை எவ்வாறு பயிரிடுகிறீர்கள்?'],
  owner: ['Own land', 'තමන්ගේ ඉඩම', 'சொந்த நிலம்'],
  tenant: ['Leased or rented land', 'බදු ගත් ඉඩම', 'குத்தகை நிலம்'],
  other: ['Other arrangement', 'වෙනත් ක්‍රමයක්', 'பிற ஏற்பாடு'],
  measure: ['Measure my paddy field', 'මගේ කුඹුර මනින්න', 'எனது வயலை அளவிடவும்'],
  measureHint: ['Mark a boundary on the satellite map or walk around the field with GPS. The result still needs officer verification.', 'චන්ද්‍රිකා සිතියමේ මායිම සලකුණු කරන්න හෝ GPS සමඟ කුඹුර වටා ඇවිදින්න. ප්‍රතිඵලය නිලධාරියා තහවුරු කළ යුතුය.', 'செயற்கைக்கோள் வரைபடத்தில் எல்லையைக் குறிக்கவும் அல்லது GPS உடன் வயலைச் சுற்றி நடக்கவும். முடிவை அதிகாரி சரிபார்க்க வேண்டும்.'],
  measurementSuccess: ['Field measurement added successfully', 'කුඹුරු මැනීම සාර්ථකව එක් කළා', 'வயல் அளவீடு வெற்றிகரமாக சேர்க்கப்பட்டது'],
  measurementSuccessBody: ['Your calculated estimate was added below. Review it before requesting field inspection. Officer verification is still required.', 'ගණනය කළ ඇස්තමේන්තුව පහත එක් කර ඇත. පරීක්ෂාව ඉල්ලීමට පෙර එය බලන්න. නිලධාරී තහවුරු කිරීම තවමත් අවශ්‍යයි.', 'கணக்கிடப்பட்ட மதிப்பீடு கீழே சேர்க்கப்பட்டுள்ளது. பார்வையைக் கோருவதற்கு முன் சரிபார்க்கவும். அதிகாரி சரிபார்ப்பு இன்னும் தேவை.'],
  areaSource: ['Measurement method', 'මැනුම් ක්‍රමය', 'அளவீட்டு முறை'],
  mapSource: ['Map boundary estimate', 'සිතියම් මායිම් ඇස්තමේන්තුව', 'வரைபட எல்லை மதிப்பீடு'],
  gpsSource: ['GPS walking estimate', 'GPS ඇවිද මැනූ ඇස්තමේන්තුව', 'GPS நடை அளவீட்டு மதிப்பீடு'],
  manualSource: ['Manually entered estimate', 'අතින් ඇතුළත් කළ ඇස්තමේන්තුව', 'கைமுறை மதிப்பீடு'],
  estimate: ['Estimated land area (optional)', 'ඇස්තමේන්තුගත වපසරිය (අනිවාර්ය නැත)', 'மதிப்பிடப்பட்ட பரப்பளவு (விருப்பமானது)'],
  areaExample: ['e.g. 1.5', 'උදා: 1.5', 'உதா: 1.5'],
  acres: ['Acres', 'අක්කර', 'ஏக்கர்'],
  hectares: ['Hectares', 'හෙක්ටයාර', 'ஹெக்டேர்'],
  estimated: ['Self-reported — not verified', 'ස්වයං වාර්තා කළ — තහවුරු කර නැත', 'சுயமாகத் தெரிவித்தது — சரிபார்க்கப்படவில்லை'],
  badArea: ['Enter a positive number or leave it empty.', 'ධන අගයක් ඇතුළත් කරන්න හෝ හිස්ව තබන්න.', 'நேர்மறை எண்ணை உள்ளிடவும் அல்லது காலியாக விடவும்.'],
  next: ['Review registration details', 'ලියාපදිංචි විස්තර බලන්න', 'பதிவு விவரங்களை மீளாய்வு செய்யவும்'],
  summary: ['Registration request preview', 'ලියාපදිංචි ඉල්ලීමේ ආදර්ශය', 'பதிவுக் கோரிக்கை மாதிரி'],
  notProvided: ['Not provided', 'ලබාදී නැත', 'வழங்கப்படவில்லை'],
  edit: ['Edit field information', 'කෙත්බිම් තොරතුරු වෙනස් කරන්න', 'வயல் தகவலைத் திருத்தவும்'],
  inspection: ['Officer field verification', 'නිලධාරී කෙත්බිම් පරීක්ෂාව', 'அதிகாரி வயல் சரிபார்ப்பு'],
  waiting: ['Not assigned — request not submitted', 'නිලධාරියෙකු පත් කර නැත — ඉල්ලීම යොමු කර නැත', 'அதிகாரி நியமிக்கப்படவில்லை — கோரிக்கை அனுப்பப்படவில்லை'],
  visitHelp: ['In the future, the responsible government office can assign an officer, contact the farmer, verify the field and record the inspection result. This preview does not book a visit.', 'අනාගතයේදී අදාළ රාජ්‍ය කාර්යාලයට නිලධාරියෙකු පත් කර, ගොවියා අමතා, කුඹුර තහවුරු කර පරීක්ෂණ ප්‍රතිඵල සටහන් කළ හැක. මෙම ආදර්ශයෙන් සංචාරයක් වෙන් කර නොමැත.', 'எதிர்காலத்தில் பொறுப்பான அரச அலுவலகம் அதிகாரியை நியமித்து விவசாயியைத் தொடர்புகொண்டு வயலைச் சரிபார்த்து ஆய்வு முடிவைப் பதிவு செய்யலாம். இந்த மாதிரி வருகையை முன்பதிவு செய்யாது.'],
  submit: ['Request field inspection (demo)', 'කුඹුරු පරීක්ෂාව ඉල්ලන්න (ආදර්ශය)', 'வயல் பார்வையைக் கோரவும் (மாதிரி)'],
  needArea: ['Enter or measure your cultivation area before requesting inspection.', 'පරීක්ෂාව ඉල්ලීමට පෙර වගා වපසරිය ඇතුළත් කරන්න හෝ මනින්න.', 'பார்வையைக் கோருவதற்கு முன் பயிரிடும் பரப்பை உள்ளிடவும் அல்லது அளவிடவும்.'],
  duplicate: ['A local demo request already exists. View its status; delete that local request before preparing another.', 'දේශීය ආදර්ශ ඉල්ලීමක් දැනටමත් ඇත. එහි තත්ත්වය බලන්න; තවත් එකක් සකස් කිරීමට පෙර එය මකන්න.', 'சாதனத்தில் ஏற்கனவே மாதிரிக் கோரிக்கை உள்ளது. அதன் நிலையைப் பாருங்கள்; மற்றொன்றைத் தயாரிக்கும் முன் அதை நீக்கவும்.'],
  finished: ['Save preview and view status', 'ආදර්ශය සුරැක තත්ත්වය බලන්න', 'மாதிரியைச் சேமித்து நிலையைப் பார்க்கவும்'],
  savingPreview: ['Saving summary…', 'සාරාංශය සුරකිමින්…', 'சுருக்கம் சேமிக்கப்படுகிறது…'],
  status: ['View registration status', 'ලියාපදිංචි තත්ත්වය බලන්න', 'பதிவு நிலையைப் பார்க்கவும்'],
  saveError: ['Unable to save the local summary. Try again.', 'දේශීය සාරාංශය සුරැකිය නොහැක. නැවත උත්සාහ කරන්න.', 'சாதனச் சுருக்கத்தைச் சேமிக்க முடியவில்லை. மீண்டும் முயலவும்.'],
  findCentre: ['Find Agrarian Service Centre', 'ගොවිජන සේවා මධ්‍යස්ථානය සොයන්න', 'கமநல சேவை நிலையத்தைக் கண்டறியவும்'],
  error: ['Unable to open the official website.', 'නිල වෙබ් අඩවිය විවෘත කළ නොහැක.', 'அதிகாரப்பூர்வ இணையதளத்தைத் திறக்க முடியவில்லை.'],
  noSubmit: ['Requesting inspection saves a demo reference and estimated area on this device only. It does not send your application or arrange an officer visit.', 'පරීක්ෂාව ඉල්ලීමෙන් ආදර්ශ යොමු අංකය හා ඇස්තමේන්තු වපසරිය මෙම උපාංගයේ පමණක් සුරැකේ. අයදුම්පත රජයට යොමු නොවේ; නිලධාරී හමුවක් සකස් නොවේ.', 'பார்வையைக் கோருவது மாதிரிக் குறிப்பு மற்றும் மதிப்பிட்ட பரப்பை இந்தச் சாதனத்தில் மட்டுமே சேமிக்கும். விண்ணப்பத்தை அனுப்பவோ அதிகாரி சந்திப்பை ஏற்பாடு செய்யவோ மாட்டாது.'],
} as const;

const PROCESS: readonly { title: Copy; icon: IconName }[] = [
  { title: T.process1, icon: 'document-text-outline' },
  { title: T.process2, icon: 'calendar-outline' },
  { title: T.process3, icon: 'location-outline' },
  { title: T.process4, icon: 'shield-checkmark-outline' },
];

export default function GovernmentFarmerRegistrationScreen() {
  const { language } = useTranslation();
  const { status, user, profile, refreshProfile, logout } = useSession();
  const { colors: C, dark } = useAppTheme();
  const tr = (v: Copy) => v[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C), [C]);
  const [step, setStep] = useState<Step>(1);
  const [confirmedKey, setConfirmedKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [savingPreview, setSavingPreview] = useState(false);
  const savingRef = useRef(false);
  const [district, setDistrict] = useState('');
  const [districtOpen, setDistrictOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [town, setTown] = useState('');
  const [detected, setDetected] = useState<string[]>([]);
  const [candidate, setCandidate] = useState<FieldPin | null>(null);
  const [pin, setPin] = useState<FieldPin | null>(null);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState(false);
  const [area, setArea] = useState('');
  const [measureOpen, setMeasureOpen] = useState(false);
  const [measurement, setMeasurement] = useState<BoundaryMeasurement | null>(null);
  const [unit, setUnit] = useState<'acres' | 'hectares'>('acres');
  const [tenure, setTenure] = useState<Tenure | null>(null);
  const active = useRef(true);
  const operation = useRef(0);
  const busy = useRef(false);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; operation.current += 1; busy.current = false; };
  }, []);

  const districts = useMemo(() => DISTRICTS.map(d => ({
    value: d.code, label: d.name[language],
    searchText: [d.name.en, d.name.si, d.name.ta].join(' ').toLowerCase(),
  })).sort((a, b) => a.label.localeCompare(b.label, language)), [language]);
  const signedIn = status === 'signedIn' && Boolean(user);
  const accountProfile = signedIn ? profile : null;
  const name = accountProfile?.fullName?.trim() || (signedIn ? user?.fullName?.trim() : '') || '';
  const contact = accountProfile?.contact?.trim() || (signedIn ? user?.contact?.trim() : '') || '';
  // The app has used district codes and names in different screens.
  // Only use a district that matches the existing district directory.
  const record = accountProfile as unknown as Record<string, unknown> | null;
  const profileLocation = typeof record?.location === 'string' ? record.location.trim() : '';
  const rawDistrict = record?.districtCode ?? record?.district;
  const rawDistrictText = typeof rawDistrict === 'string' ? rawDistrict.trim().toLowerCase() : '';
  const profileDistrict = districts.find(d =>
    rawDistrictText && (String(d.value).toLowerCase() === rawDistrictText ||
      DISTRICTS.some(item => item.code === d.value &&
        [item.name.en, item.name.si, item.name.ta].some(label => label.toLowerCase() === rawDistrictText)))
  );
  const profileArea = accountProfile?.cultivationArea;
  const profileUnit = accountProfile?.areaUnit;
  const hasProfileArea = typeof profileArea === 'number' && Number.isFinite(profileArea) &&
    profileArea > 0 && (profileUnit === 'acres' || profileUnit === 'hectares');
  // An authenticated account is enough to prepare a local preview.
  // The missing farm profile must never be treated as official verification.
  const validProfile = Boolean(signedIn && name && contact);
  const profileKey = JSON.stringify([signedIn ? user?.id : null, Boolean(accountProfile), name, contact, profileLocation, profileDistrict?.value, profileArea, profileUnit]);
  const confirmed = validProfile && confirmedKey === profileKey;
  const districtName = districts.find(d => d.value === district)?.label ?? '';

  // A changed profile must be reviewed again. Switching accounts clears
  // all local registration fields so one farmer never sees another draft.
  useEffect(() => {
    setConfirmedKey(null);
    setStep(1);
    setMeasureOpen(false);
  }, [profileKey]);

  const accountId = signedIn ? user?.id : undefined;
  const currentAccountId = useRef(accountId);
  currentAccountId.current = accountId;
  useEffect(() => {
    operation.current += 1;
    busy.current = false;
    setLocating(false);
    setDistrict('');
    setDistrictOpen(false);
    setSearch('');
    setTown('');
    setDetected([]);
    setCandidate(null);
    setPin(null);
    setGpsError(false);
    setArea('');
    setMeasurement(null);
    setMeasureOpen(false);
    setUnit('acres');
    setTenure(null);
    setConfirmedKey(null);
    setStep(1);
  }, [accountId]);
  const filtered = districts.filter(d => d.searchText.includes(search.trim().toLowerCase()));
  const suggestions = useMemo(() => searchTowns(town, detected), [town, detected]);
  const decimal = area.trim().replace(',', '.');
  const amount = Number(decimal);
  const validArea = !decimal || (/^\d+(\.\d+)?$/.test(decimal) && Number.isFinite(amount) && amount > 0);
  const complete = Boolean(confirmed && district && town.trim() && tenure && validArea && !locating);
  const warning = dark ? '#F5C981' : '#855719';
  const warningBg = dark ? '#3E3321' : '#FCF0D8';

  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/government-services' as Href);
  }, []);
  const back = useCallback(() => {
    if (measureOpen) setMeasureOpen(false);
    else if (districtOpen) setDistrictOpen(false);
    else if (!confirmed && step !== 1) setStep(1);
    else if (step === 3) setStep(2);
    else if (step === 2) setStep(1);
    else leave();
  }, [districtOpen, measureOpen, step, leave, confirmed]);
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => sub.remove();
  }, [back]));

  async function locate() {
    if (!confirmed || busy.current) return;
    busy.current = true;
    const id = ++operation.current;
    setLocating(true);
    setGpsError(false);
    setCandidate(null);
    setPin(null);
    discardMeasurement();
    setDetected([]);
    try {
      const result = await getFieldLocationSuggestions();
      if (!active.current || id !== operation.current) return;
      if (result.status !== 'ok') { setGpsError(true); return; }
      setCandidate(result.pin);
      setDetected(result.suggestions);
    } catch {
      if (active.current && id === operation.current) setGpsError(true);
    } finally {
      if (active.current && id === operation.current) { busy.current = false; setLocating(false); }
    }
  }

  function discardMeasurement() {
    if (measurement) {
      setMeasurement(null);
      setArea('');
    }
  }

  function changeTown(value: string) {
    if (town !== value) discardMeasurement();
    setTown(value);
    setPin(null);
  }

  function measuredText(value: number) {
    // Keep the estimate readable without rounding a tiny nonzero area to zero.
    return String(Number(value.toFixed(value < 0.01 ? 5 : 3)));
  }

  function changeUnit(next: 'acres' | 'hectares') {
    if (measurement) setArea(measuredText(measurement[next]));
    setUnit(next);
  }

  function acceptMeasurement(value: BoundaryMeasurement) {
    if (!confirmed || !signedIn) { setMeasureOpen(false); return; }
    setMeasurement(value);
    setArea(measuredText(value[unit]));
    setMeasureOpen(false);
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
  function choice(label: Copy, selected: boolean, onPress: () => void) {
    return (
      <Pressable accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={onPress} style={[s.choice, selected && s.choiceActive]}>
        <Text style={s.choiceText}>{tr(label)}</Text>
        <Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={selected ? C.primary : C.textSecondary} />
      </Pressable>
    );
  }
  function note(body: Copy) {
    return <View style={[s.notice, { backgroundColor: warningBg }]}><Ionicons name="information-circle-outline" size={22} color={warning} /><Text style={s.noticeText}>{tr(body)}</Text></View>;
  }
  function row(label: Copy, value: string) {
    return <View style={s.summaryRow}><Text style={s.caption}>{tr(label)}</Text><Text style={s.summaryValue}>{value}</Text></View>;
  }
  const pinText = (p: FieldPin) => p.latitude.toFixed(5) + ', ' + p.longitude.toFixed(5);

  function startField() {
    if (!confirmed) return;
    if (!district && profileDistrict) setDistrict(profileDistrict.value);
    setStep(2);
  }

  function viewStatus() {
    router.push({ pathname: '/government-service-details', params: { service: 'registration-status' } } as Href);
  }

  async function saveAndViewStatus(submit = false) {
    if (!complete || !accountId || savingRef.current) return;
    if (submit && (!decimal || !validArea)) return;
    const id = accountId;
    savingRef.current = true;
    setSavingPreview(true);
    try {
      const source = measurement?.method ?? 'manual';
      const result = submit
        ? await submitDemoInspectionRequest(id, amount, unit, source)
        : await saveRegistrationPreview(id, decimal ? amount : null, unit, source);
      if (active.current && currentAccountId.current === id) {
        if (result === 'existing-request') Alert.alert(tr(T.duplicate));
        viewStatus();
      }
    } catch {
      if (active.current && currentAccountId.current === id) Alert.alert(tr(T.saveError));
    } finally {
      savingRef.current = false;
      if (active.current) setSavingPreview(false);
    }
  }

  function profileAreaLabel() {
    return hasProfileArea && (profileUnit === 'acres' || profileUnit === 'hectares')
      ? String(profileArea) + ' ' + tr(T[profileUnit])
      : tr(T.notProvided);
  }

  function editAppProfile() {
    router.push('/edit-profile' as Href);
  }

  async function reloadProfile() {
    if (refreshing) return;
    setRefreshing(true);
    try { await refreshProfile(); }
    catch { Alert.alert(tr(T.refreshError)); }
    finally { if (active.current) setRefreshing(false); }
  }

  function signOutForRecovery() {
    if (signingOut || refreshing) return;
    Alert.alert(tr(T.signOut), tr(T.signOutConfirm), [
      { text: tr(T.close), style: 'cancel' },
      { text: tr(T.signOut), style: 'destructive', onPress: () => {
        setSigningOut(true);
        void logout().catch(() => Alert.alert(tr(T.signOutError))).finally(() => {
          if (active.current) setSigningOut(false);
        });
      } },
    ]);
  }

  function profileRecoveryActions() {
    return (
      <>
        {refreshing && <ActivityIndicator color={C.primary} />}
        {action('refresh-outline', T.refresh, () => void reloadProfile(), true, refreshing || signingOut)}
        {action('log-out-outline', T.signOut, signOutForRecovery, true, refreshing || signingOut)}
      </>
    );
  }

  // Keep government information public, but require an app account to use
  // this registration preview or access its farmer-specific fields.
  if (status === 'loading' || !signedIn || (!accountProfile && !validProfile)) {
    return (
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={s.screen}>
        <StatusBar style="light" />
        <View style={s.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr(T.back)} onPress={leave} style={s.backButton}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </Pressable>
          <Text style={s.headerTitle}>{tr(T.title)}</Text>
        </View>
        <ScrollView style={{ flex: 1, backgroundColor: C.background }} contentContainerStyle={s.content}>
          <View style={s.card}>
            <View style={s.bannerIcon}><Ionicons name="person-circle-outline" size={40} color="#215B3C" /></View>
            {status === 'loading' ? (
              <View style={s.titleRow}><ActivityIndicator color={C.primary} /><Text style={s.heading}>{tr(T.loadingProfile)}</Text></View>
            ) : !signedIn ? (
              <>
                <Text style={s.heading}>{tr(T.signInFirst)}</Text>
                <Text style={s.body}>{tr(T.signInHelp)}</Text>
                {action('person-add-outline', T.register, () => router.push({ pathname: '/register', params: { fromGovernment: '1' } } as Href))}
                <Text style={[s.caption, { textAlign: 'center' }]}>{tr(T.existingAccount)}</Text>
                {action('log-in-outline', T.login, () => router.push({ pathname: '/login', params: { fromGovernment: '1' } } as Href), true)}
                {action('clipboard-outline', T.status, viewStatus, true)}
              </>
            ) : (
              <>
                <Text style={s.heading}>{tr(T.missingProfile)}</Text>
                {profileRecoveryActions()}
                {action('clipboard-outline', T.status, viewStatus, true)}
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }


  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.screen}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr(T.back)} onPress={back} style={s.backButton}><Ionicons name="arrow-back" size={24} color="#FFFFFF" /></Pressable>
        <Text style={s.headerTitle}>{tr(T.title)}</Text>
        <Ionicons name="person-add-outline" size={25} color="#EAC879" />
      </View>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.progress}>
          {T.steps.map((label, i) => {
            const n = i + 1;
            return <View key={n} style={s.progressItem}>
              {n < T.steps.length && <View style={s.progressLine} />}
              <View style={[s.stepCircle, n <= step && s.stepActive]}>{n < step ? <Ionicons name="checkmark" size={17} color={C.onHeader} /> : <Text style={[s.stepNumber, n === step && { color: C.onHeader }]}>{n}</Text>}</View>
              <Text style={[s.stepLabel, n === step && { color: C.primary }]}>{tr(label)}</Text>
            </View>;
          })}
        </View>
        <View style={[s.demoStrip, { backgroundColor: warningBg }]}><Ionicons name="flask-outline" size={19} color={warning} /><Text style={[s.demoLabel, { color: warning }]}>{tr(T.demo)}</Text></View>
        <ScrollView key={step} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
          {step === 1 && <>
            <ImageBackground source={BANNER} resizeMode="cover" style={s.banner}>
              <LinearGradient colors={['rgba(10,49,32,0.93)', 'rgba(17,66,39,0.74)']} style={s.bannerInner}>
                <View style={{ flex: 1, gap: 7 }}><Text style={s.bannerTitle}>{tr(T.hero)}</Text><Text style={s.bannerBody}>{tr(T.intro)}</Text></View>
                <View style={s.bannerIcon}><Ionicons name="person-add" size={38} color="#215B3C" /></View>
              </LinearGradient>
            </ImageBackground>
            {action('clipboard-outline', T.status, viewStatus, true)}
            <View style={s.card}>
              <View style={s.titleRow}><Ionicons name="person-circle-outline" size={29} color={C.primary} /><Text style={s.heading}>{tr(T.accountHeading)}</Text></View>
              {row(T.name, name || tr(T.notProvided))}
              {row(T.contact, contact || tr(T.notProvided))}
              {row(T.profileLocation, profileLocation || tr(T.notProvided))}
              {row(T.profileDistrict, profileDistrict?.label ?? tr(T.notProvided))}
              {row(T.profileArea, profileAreaLabel())}
              <Text style={s.caption}>{tr(T.accountHint)}</Text>
              {accountProfile ? action('create-outline', T.editProfile, editAppProfile, true) : (
                <>
                  {note(T.accountFallback)}
                  {profileRecoveryActions()}
                </>
              )}
              {!validProfile && note(T.incompleteProfile)}
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: confirmed, disabled: !validProfile }}
                disabled={!validProfile}
                onPress={() => setConfirmedKey(confirmed ? null : profileKey)}
                style={[s.checkRow, confirmed && s.choiceActive, !validProfile && { opacity: 0.5 }]}
              >
                <Ionicons name={confirmed ? 'checkbox' : 'square-outline'} size={24} color={C.primary} />
                <Text style={s.checkText}>{tr(T.confirmProfile)}</Text>
              </Pressable>
            </View>
            <View style={s.card}>
              <Text style={s.heading}>{tr(T.before)}</Text>
              {PROCESS.map((item, i) => <View key={i} style={s.timelineRow}><View style={s.timelineIcon}><Ionicons name={item.icon} size={22} color={C.primary} /></View><Text style={s.checkText}>{tr(item.title)}</Text></View>)}
            </View>
            {note(T.privacy)}
            <Text style={s.caption}>{tr(T.account)}</Text>
          </>}
          {step === 2 && confirmed && <>
            <View style={s.card}>
              <Text style={s.heading}>{tr(T.district)}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={tr(T.selectDistrict)} onPress={() => { setSearch(''); setDistrictOpen(true); }} style={s.fieldButton}>
                <Ionicons name="location-outline" size={22} color={C.primary} /><Text style={s.fieldText}>{districtName || tr(T.selectDistrict)}</Text><Ionicons name="chevron-down" size={20} color={C.textSecondary} />
              </Pressable>
              <Text style={s.heading}>{tr(T.town)}</Text>
              <TextInput accessibilityLabel={tr(T.searchTown)} value={town} onChangeText={changeTown} placeholder={tr(T.searchTown)} placeholderTextColor={C.textSecondary} style={s.input} maxLength={80} />
              {suggestions.filter(item => item.label.toLowerCase() !== town.trim().toLowerCase()).map(item => <Pressable key={item.label} accessibilityRole="button" onPress={() => changeTown(item.label)} style={s.fieldButton}><Ionicons name="location-outline" size={19} color={C.primary} /><Text style={s.fieldText}>{item.label}</Text></Pressable>)}
              <Text style={s.caption}>{tr(T.townHelp)}</Text>
            </View>
            <View style={s.card}>
              <Text style={s.heading}>{tr(T.gps)}</Text>
              <Text style={s.body}>{tr(T.gpsHelp)}</Text>
              <Pressable accessibilityRole="button" disabled={locating} accessibilityState={{ disabled: locating }} onPress={() => void locate()} style={s.action}>
                {locating ? <ActivityIndicator color={C.onHeader} /> : <Ionicons name="locate-outline" size={24} color={C.onHeader} />}
                <Text style={s.actionText}>{tr(locating ? T.finding : T.gps)}</Text>
              </Pressable>
              {gpsError && note(T.unavailable)}
              {candidate && <View style={s.notice}>
                <View style={{ flex: 1, gap: 7 }}>
                  <Text style={s.heading}>{tr(T.candidate)}</Text>
                  <Text style={s.body}>{pinText(candidate)}</Text>
                  {candidate.accuracy !== null && <Text style={s.caption}>{tr(T.accuracy)}: ±{Math.round(candidate.accuracy)} m</Text>}
                  {action('checkmark-circle-outline', T.confirmPin, () => { discardMeasurement(); setPin(candidate); setCandidate(null); }, true, !district || !town.trim())}
                </View>
              </View>}
              {pin && <View style={s.notice}><View style={{ flex: 1, gap: 6 }}><Text style={s.heading}>{tr(T.pin)}</Text><Text style={s.body}>{pinText(pin)}</Text>{action('trash-outline', T.remove, () => { discardMeasurement(); setPin(null); setCandidate(null); }, true)}</View></View>}
              <Text style={s.caption}>{tr(T.notBoundary)}</Text>
            </View>
            <View style={s.card}>
              <Text style={s.heading}>{tr(T.tenure)}</Text>
              {choice(T.owner, tenure === 'owner', () => setTenure('owner'))}
              {choice(T.tenant, tenure === 'tenant', () => setTenure('tenant'))}
              {choice(T.other, tenure === 'other', () => setTenure('other'))}
            </View>
            <View style={s.card}>
              <Text style={s.heading}>{tr(T.measure)}</Text>
              <Text style={s.body}>{tr(T.measureHint)}</Text>
              {action('map-outline', T.measure, () => setMeasureOpen(true), false, locating)}
              {measurement && (
                <>
                  <View accessibilityLiveRegion="polite" style={[s.notice, { backgroundColor: C.primaryLight }]}>
                    <Ionicons name="checkmark-circle" size={28} color={C.primary} />
                    <View style={{ flex: 1, gap: 5 }}>
                      <Text style={[s.heading, { color: C.primary }]}>{tr(T.measurementSuccess)}</Text>
                      <Text style={[s.summaryValue, { color: C.text }]}>{area} {tr(T[unit])}</Text>
                      <Text style={s.caption}>{tr(T.measurementSuccessBody)}</Text>
                    </View>
                  </View>
                  {row(T.areaSource, tr(measurement.method === 'gps' ? T.gpsSource : T.mapSource))}
                </>
              )}
              <Text style={s.heading}>{tr(T.estimate)}</Text>
              <TextInput accessibilityLabel={tr(T.estimate)} value={area} onChangeText={text => { setMeasurement(null); setArea(text); }} keyboardType="decimal-pad" placeholder={tr(T.areaExample)} placeholderTextColor={C.textSecondary} style={s.input} maxLength={12} />
              {!validArea && <Text style={s.error}>{tr(T.badArea)}</Text>}
              <View style={s.choiceRow}>{choice(T.acres, unit === 'acres', () => changeUnit('acres'))}{choice(T.hectares, unit === 'hectares', () => changeUnit('hectares'))}</View>
              {hasProfileArea && (profileUnit === 'acres' || profileUnit === 'hectares') && action('copy-outline', T.useProfileArea, () => {
                setMeasurement(null);
                setArea(String(profileArea));
                setUnit(profileUnit);
              }, true)}
              <Text style={s.caption}>{tr(T.estimated)}</Text>
            </View>
          </>}
          {step === 3 && confirmed && <>
            <View style={s.card}>
              <View style={s.titleRow}><Ionicons name="clipboard-outline" size={26} color={C.primary} /><Text style={s.heading}>{tr(T.summary)}</Text></View>
              {row(T.name, name)}
              {row(T.contact, contact)}
              {accountProfile
                ? action('create-outline', T.editProfile, editAppProfile, true)
                : action('person-outline', T.accountHeading, () => setStep(1), true)}
              {row(T.district, districtName)}
              {row(T.town, town.trim())}
              {row(T.pin, pin ? pinText(pin) : tr(T.noGps))}
              {row(T.tenure, tenure ? tr(T[tenure]) : tr(T.notProvided))}
              {row(T.estimate, decimal ? decimal + ' ' + tr(T[unit]) : tr(T.notProvided))}
              {decimal && row(T.areaSource, tr(measurement ? (measurement.method === 'gps' ? T.gpsSource : T.mapSource) : T.manualSource))}
              <Text style={s.caption}>{tr(T.estimated)}</Text>
              {action('create-outline', T.edit, () => setStep(2), true)}
            </View>
            <View style={s.card}>
              <View style={s.titleRow}><Ionicons name="people-outline" size={27} color={C.primary} /><Text style={s.heading}>{tr(T.inspection)}</Text></View>
              <View style={[s.notice, { backgroundColor: warningBg }]}><Ionicons name="time-outline" size={23} color={warning} /><Text style={[s.noticeText, { color: warning }]}>{tr(T.waiting)}</Text></View>
              <Text style={s.body}>{tr(T.visitHelp)}</Text>
            </View>
            {note(T.noSubmit)}
            {!decimal && note(T.needArea)}
            {action('save-outline', T.finished, () => void saveAndViewStatus(), true, !complete || savingPreview)}
            {action('location-outline', T.findCentre, () => { void Linking.openURL(LINKS.centres).catch(() => Alert.alert(tr(T.error))); }, true)}
          </>}
        </ScrollView>
        <SafeAreaView edges={['bottom']} style={s.footer}>
          {step === 1 && action('arrow-forward', T.start, startField, false, !confirmed)}
          {step === 2 && action('arrow-forward', T.next, () => setStep(3), false, !complete)}
          {step === 3 && action('send-outline', savingPreview ? T.savingPreview : T.submit,
            () => void saveAndViewStatus(true), false, !complete || !decimal || savingPreview)}
        </SafeAreaView>
      </KeyboardAvoidingView>
      <Modal visible={measureOpen && confirmed && signedIn && step === 2}
        animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setMeasureOpen(false)}>
        {measureOpen && confirmed && signedIn && step === 2 && (
          <FieldMeasurementScreen
            initialCenter={pin}
            initialMeasurement={measurement}
            onClose={() => setMeasureOpen(false)}
            onConfirm={acceptMeasurement}
          />
        )}
      </Modal>
      <Modal visible={districtOpen} animationType="slide" onRequestClose={() => setDistrictOpen(false)}>
        <SafeAreaView style={s.modalScreen}>
          {districtOpen && <StatusBar style={dark ? 'light' : 'dark'} />}
          <View style={s.modalHeader}><Text style={s.heading}>{tr(T.selectDistrict)}</Text><Pressable accessibilityRole="button" accessibilityLabel={tr(T.close)} onPress={() => setDistrictOpen(false)} style={s.yearButton}><Ionicons name="close" size={24} color={C.text} /></Pressable></View>
          <TextInput value={search} onChangeText={setSearch} accessibilityLabel={tr(T.searchDistrict)} placeholder={tr(T.searchDistrict)} placeholderTextColor={C.textSecondary} style={s.input} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingVertical: 12 }}>
            {filtered.map(item => <Pressable key={item.value} accessibilityRole="radio" accessibilityState={{ checked: district === item.value }} onPress={() => { if (district !== item.value) discardMeasurement(); setDistrict(item.value); setPin(null); setDistrictOpen(false); }} style={[s.fieldButton, district === item.value && s.choiceActive]}><Text style={s.fieldText}>{item.label}</Text><Ionicons name={district === item.value ? 'checkmark-circle' : 'chevron-forward'} size={20} color={C.primary} /></Pressable>)}
            {!filtered.length && <Text style={s.caption}>{tr(T.noMatches)}</Text>}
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
