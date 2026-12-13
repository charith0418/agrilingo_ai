import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../components/common/AppButton';
import { AppInput } from '../components/common/AppInput';
import { colors } from '../theme';

/* ------------------------------------------------------------------ */
/* Types & constants                                                   */
/* ------------------------------------------------------------------ */

type Language = 'en' | 'si' | 'ta';
type Photo = { uri: string; base64?: string };
type Stage = 'seedling' | 'tillering' | 'panicle' | 'flowering' | 'harvesting';
type Symptom = 'yellow' | 'brown' | 'drying' | 'white' | 'wilting' | 'other';
type Level = 'low' | 'moderate' | 'high';

type FieldLocation = {
  id: string;
  name: string;
  leafPhotos: Photo[]; // Step 1: paddy leaf photos only (3-6)
  fieldPhoto: Photo | null; // Step 2: one field photo
  area: string;
  areaUnit: 'acres' | 'hectares';
  totalPlants: string;
  affectedPlants: string;
  cropStage: Stage | '';
  symptoms: Symptom[];
  notes: string;
};

type Props = {
  language?: Language;
  onRequestVisit?: () => void;
  handleSafeArea?: boolean;
};

const MIN_PHOTOS = 3;
const MAX_PHOTOS = 6;
const MAX_LOCATIONS = 5;

const C = {
  bg: colors.background,
  card: colors.surface,
  card2: colors.primaryLight,
  primary: colors.primary,
  secondary: colors.secondary,
  text: colors.text,
  muted: colors.textSecondary,
  border: colors.border,
  error: colors.error,
  warning: colors.warning,
  success: colors.success,
  onPrimary: colors.surface,
};

const levelColor: Record<Level, string> = { low: C.success, moderate: C.warning, high: C.error };
const levelIcon: Record<Level, keyof typeof MaterialCommunityIcons.glyphMap> = {
  low: 'check-circle-outline',
  moderate: 'alert-outline',
  high: 'alert-circle-outline',
};
const getLevel = (pct: number): Level => (pct > 30 ? 'high' : pct >= 10 ? 'moderate' : 'low');

const stageKeys: Stage[] = ['seedling', 'tillering', 'panicle', 'flowering', 'harvesting'];
const symptomKeys: Symptom[] = ['yellow', 'brown', 'drying', 'white', 'wilting', 'other'];

let idCounter = 0;
const newLocation = (): FieldLocation => ({
  id: `loc-${Date.now()}-${idCounter++}`,
  name: '',
  leafPhotos: [],
  fieldPhoto: null,
  area: '',
  areaUnit: 'acres',
  totalPlants: '',
  affectedPlants: '',
  cropStage: '',
  symptoms: [],
  notes: '',
});

const escapeHtml = (value: string) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const toPhoto = (a: ImagePicker.ImagePickerAsset): Photo => ({ uri: a.uri, base64: a.base64 ?? undefined });

/* ------------------------------------------------------------------ */
/* Translations                                                        */
/* ------------------------------------------------------------------ */

const translations = {
  en: {
    assessment: 'Field Assessment',
    subtitle: 'Monitor your paddy field condition',
    stepLeaf: 'Leaf Photos',
    stepDetails: 'Field Details',
    stepReview: 'Review & Results',
    addLocation: 'Add Location',
    removeLocation: 'Remove location',
    removeLocationConfirm: 'Remove this location and all its data?',
    cancel: 'Cancel',
    locationLimit: 'Location limit reached',
    locationLimitMessage: (max: number) => `You can add up to ${max} locations.`,
    atLeastOne: 'At least one location is required.',
    location: 'Location',
    leafPhotos: 'Paddy Leaf Photos',
    leafInstruction: 'Add 3–6 close-up photos of paddy leaves for each location. Include affected leaves.',
    uploadDesc: 'Upload paddy leaf photos separately for this location',
    gallery: 'Gallery',
    camera: 'Camera',
    selected: 'Selected Photos',
    noPhotos: 'No photos selected',
    minPhotos: (n: number) => `Minimum 3 photos required. ${n}/3 uploaded.`,
    next: 'Continue to Field Details',
    back: 'Back',
    continue: 'Continue',
    details: 'Field Details',
    fieldPhoto: 'Field Photo',
    fieldPhotoDesc: 'Add one photo that shows this part of the field',
    fieldPhotoError: 'Add a field photo for every location.',
    locationName: 'Location / Plot Name',
    locationPlaceholder: 'e.g. North field',
    area: 'Field Area',
    acres: 'Acres',
    hectares: 'Hectares',
    total: 'Total Plants',
    affected: 'Affected Plants',
    plantsPlaceholder: 'Enter plant count',
    stage: 'Crop Growth Stage',
    symptoms: 'Observed Symptoms',
    notes: 'Additional Notes',
    notesPlaceholder: 'Describe what you noticed...',
    seedling: 'Seedling',
    tillering: 'Tillering',
    panicle: 'Panicle initiation',
    flowering: 'Flowering',
    harvesting: 'Harvesting',
    yellow: 'Yellow leaves',
    brown: 'Brown spots',
    drying: 'Leaf drying',
    white: 'White patches',
    wilting: 'Plant wilting',
    other: 'Other symptoms',
    reviewTitle: 'Review & Results',
    overall: 'Overall Field Assessment',
    totalLocations: 'Total Locations',
    totalPlantsLabel: 'Total Plants',
    affectedPlantsLabel: 'Affected Plants',
    percentage: 'Overall Affected Percentage',
    low: 'Low Impact',
    moderate: 'Moderate Impact',
    high: 'High Impact',
    lowDesc: 'The affected plant percentage is low. Continue regular field monitoring.',
    moderateDesc: 'Some plants are affected. Monitor the field carefully and take suitable action.',
    highDesc: 'A high percentage of plants are affected. Further inspection and agricultural advice are recommended.',
    edit: 'Edit',
    share: 'Share PDF Report',
    download: 'Save PDF Report',
    visit: 'Request Volunteer Visit',
    new: 'Start New Assessment',
    warning:
      'This is a preliminary assessment based on entered plant counts. It is not an AI disease diagnosis. Please confirm with an agricultural officer.',
    required: 'Required information',
    photoError: 'Each location needs at least 3 paddy leaf photos.',
    nameError: 'Enter a name for every location.',
    areaError: 'Enter a valid field area for every location.',
    plantError: 'Enter valid total and affected plant counts.',
    countError: 'Affected plants cannot exceed total plants.',
    stageError: 'Select a crop growth stage for every location.',
    symptomError: 'Select at least one symptom for every location.',
    permission: 'Permission required',
    galleryPermission: 'Please allow gallery access.',
    cameraPermission: 'Please allow camera access.',
    limit: 'Photo limit reached',
    limitMessage: 'You can upload up to 6 photos per location.',
    error: 'Error',
    galleryError: 'Unable to open gallery.',
    cameraError: 'Unable to open camera.',
    removePhoto: 'Remove photo',
    report: 'Multi-location Field Assessment Report',
    date: 'Date',
    none: 'None',
    saved: 'Report saved',
    savedMessage: 'The PDF report was saved.',
    unavailable: 'Sharing is not available on this device.',
    reportError: 'Unable to create or share the PDF report.',
    footer: 'Govi Saviya AI • Smart Farming Support',
  },
  si: {
    assessment: 'ක්ෂේත්‍ර පරීක්ෂාව',
    subtitle: 'ඔබගේ වී වගාවේ තත්ත්වය පරීක්ෂා කරන්න',
    stepLeaf: 'වී කොළ ඡායාරූප',
    stepDetails: 'ක්ෂේත්‍ර විස්තර',
    stepReview: 'සමාලෝචනය සහ ප්‍රතිඵල',
    addLocation: 'නව ස්ථානයක් එක් කරන්න',
    removeLocation: 'ස්ථානය ඉවත් කරන්න',
    removeLocationConfirm: 'මෙම ස්ථානය සහ එහි සියලු දත්ත ඉවත් කරන්නද?',
    cancel: 'අවලංගු කරන්න',
    locationLimit: 'ස්ථාන සීමාව',
    locationLimitMessage: (max: number) => `ස්ථාන ${max}ක් දක්වා එක් කළ හැක.`,
    atLeastOne: 'අවම වශයෙන් එක් ස්ථානයක් අවශ්‍යයි.',
    location: 'ස්ථානය',
    leafPhotos: 'වී කොළ ඡායාරූප',
    leafInstruction: 'එක් ස්ථානයකට වී කොළවල සමීප ඡායාරූප 3–6ක් එක් කරන්න. හානි වූ කොළ ඇතුළත් කරන්න.',
    uploadDesc: 'මෙම ස්ථානයට වී කොළ ඡායාරූප වෙන වෙනම එක් කරන්න',
    gallery: 'ගැලරිය',
    camera: 'කැමරාව',
    selected: 'තෝරාගත් ඡායාරූප',
    noPhotos: 'ඡායාරූප තෝරා නැත',
    minPhotos: (n: number) => `අවම ඡායාරූප 3ක් අවශ්‍යයි. ${n}/3`,
    next: 'ක්ෂේත්‍ර විස්තර වෙත යන්න',
    back: 'ආපසු',
    continue: 'ඉදිරියට',
    details: 'ක්ෂේත්‍ර විස්තර',
    fieldPhoto: 'කුඹුරේ ඡායාරූපය',
    fieldPhotoDesc: 'කුඹුරේ මෙම කොටස පෙන්වන ඡායාරූපයක් එක් කරන්න',
    fieldPhotoError: 'සෑම ස්ථානයකටම කුඹුරේ ඡායාරූපයක් එක් කරන්න.',
    locationName: 'ස්ථානය / කුඹුරු කොටසේ නම',
    locationPlaceholder: 'උදා: උතුරු කුඹුර',
    area: 'කුඹුරු ප්‍රමාණය',
    acres: 'අක්කර',
    hectares: 'හෙක්ටයාර්',
    total: 'මුළු පැළ ගණන',
    affected: 'හානි වූ පැළ ගණන',
    plantsPlaceholder: 'පැළ ගණන ඇතුළත් කරන්න',
    stage: 'වගාවේ වර්ධන අවධිය',
    symptoms: 'නිරීක්ෂණය කළ රෝග ලක්ෂණ',
    notes: 'අමතර සටහන්',
    notesPlaceholder: 'ඔබ නිරීක්ෂණය කළ දේ ලියන්න...',
    seedling: 'පැළ අවධිය',
    tillering: 'අංකුර අවධිය',
    panicle: 'මල් කිනිති ආරම්භය',
    flowering: 'මල් පිපීම',
    harvesting: 'අස්වනු නෙළීම',
    yellow: 'කොළ කහ පැහැ වීම',
    brown: 'දුඹුරු පැල්ලම්',
    drying: 'කොළ වියළීම',
    white: 'සුදු පැල්ලම්',
    wilting: 'පැළ මැලවීම',
    other: 'වෙනත් ලක්ෂණ',
    reviewTitle: 'සමාලෝචනය සහ ප්‍රතිඵල',
    overall: 'සමස්ත ක්ෂේත්‍ර පරීක්ෂණය',
    totalLocations: 'මුළු ස්ථාන ගණන',
    totalPlantsLabel: 'මුළු පැළ ගණන',
    affectedPlantsLabel: 'හානි වූ පැළ ගණන',
    percentage: 'සමස්ත හානි වූ පැළ ප්‍රතිශතය',
    low: 'අඩු බලපෑම',
    moderate: 'මධ්‍යස්ථ බලපෑම',
    high: 'ඉහළ බලපෑම',
    lowDesc: 'හානි වූ පැළ ප්‍රතිශතය අඩුය. වගාව නිරන්තරයෙන් පරීක්ෂා කරන්න.',
    moderateDesc: 'පැළ කිහිපයකට හානි වී ඇත. වගාව පිළිබඳ අවධානයෙන් සිටින්න.',
    highDesc: 'පැළ විශාල ප්‍රමාණයකට හානි වී ඇත. වැඩිදුර පරීක්ෂාවක් සහ කෘෂිකාර්මික උපදෙස් ලබාගන්න.',
    edit: 'සංස්කරණය',
    share: 'PDF වාර්තාව බෙදාගන්න',
    download: 'PDF වාර්තාව සුරකින්න',
    visit: 'නිලධාරියෙකුගේ පැමිණීමක් ඉල්ලන්න',
    new: 'නව පරීක්ෂාවක් ආරම්භ කරන්න',
    warning:
      'මෙය ඇතුළත් කළ පැළ ගණන අනුව ගණනය කළ මූලික ප්‍රතිඵලයකි. මෙය AI රෝග හඳුනාගැනීමක් නොවේ. කෘෂිකර්ම නිලධාරියෙකුගෙන් උපදෙස් ලබාගන්න.',
    required: 'අවශ්‍ය තොරතුරු',
    photoError: 'සෑම ස්ථානයකටම අවම වශයෙන් වී කොළ ඡායාරූප 3ක් අවශ්‍යයි.',
    nameError: 'සෑම ස්ථානයකටම නමක් ඇතුළත් කරන්න.',
    areaError: 'සෑම ස්ථානයකටම නිවැරදි ප්‍රමාණයක් ඇතුළත් කරන්න.',
    plantError: 'නිවැරදි මුළු සහ හානි වූ පැළ ගණන ඇතුළත් කරන්න.',
    countError: 'හානි වූ පැළ ගණන මුළු පැළ ගණනට වඩා වැඩි විය නොහැක.',
    stageError: 'සෑම ස්ථානයකටම වර්ධන අවධිය තෝරන්න.',
    symptomError: 'සෑම ස්ථානයකටම අවම වශයෙන් එක් ලක්ෂණයක් තෝරන්න.',
    permission: 'අවසර අවශ්‍යයි',
    galleryPermission: 'ගැලරිය භාවිතයට අවසර ලබා දෙන්න.',
    cameraPermission: 'කැමරාව භාවිතයට අවසර ලබා දෙන්න.',
    limit: 'ඡායාරූප සීමාව',
    limitMessage: 'එක් ස්ථානයකට ඡායාරූප 6ක් දක්වා එක් කළ හැක.',
    error: 'දෝෂයකි',
    galleryError: 'ගැලරිය විවෘත කළ නොහැකි විය.',
    cameraError: 'කැමරාව විවෘත කළ නොහැකි විය.',
    removePhoto: 'ඡායාරූපය ඉවත් කරන්න',
    report: 'බහු ස්ථාන ක්ෂේත්‍ර පරීක්ෂණ වාර්තාව',
    date: 'දිනය',
    none: 'නැත',
    saved: 'වාර්තාව සුරැකිණි',
    savedMessage: 'PDF වාර්තාව සුරකින ලදි.',
    unavailable: 'මෙම උපාංගයේ බෙදාගැනීම ලබාගත නොහැක.',
    reportError: 'PDF වාර්තාව සෑදීමට හෝ බෙදාගැනීමට නොහැකි විය.',
    footer: 'Govi Saviya AI • ස්මාර්ට් කෘෂිකාර්මික සහාය',
  },
  ta: {
    assessment: 'வயல் மதிப்பீடு',
    subtitle: 'உங்கள் நெல் வயலின் நிலையை கண்காணிக்கவும்',
    stepLeaf: 'இலை படங்கள்',
    stepDetails: 'வயல் விவரங்கள்',
    stepReview: 'மதிப்பாய்வு & முடிவுகள்',
    addLocation: 'இடத்தைச் சேர்க்கவும்',
    removeLocation: 'இடத்தை நீக்கவும்',
    removeLocationConfirm: 'இந்த இடத்தையும் அதன் அனைத்து தகவல்களையும் நீக்கவா?',
    cancel: 'ரத்து செய்',
    locationLimit: 'இட வரம்பு',
    locationLimitMessage: (max: number) => `அதிகபட்சம் ${max} இடங்களைச் சேர்க்கலாம்.`,
    atLeastOne: 'குறைந்தது ஒரு இடம் தேவை.',
    location: 'இடம்',
    leafPhotos: 'நெல் இலை படங்கள்',
    leafInstruction: 'ஒவ்வொரு இடத்திற்கும் நெல் இலைகளின் அருகிலான 3–6 படங்களைச் சேர்க்கவும். பாதிக்கப்பட்ட இலைகளையும் சேர்க்கவும்.',
    uploadDesc: 'இந்த இடத்திற்கு நெல் இலை படங்களைத் தனியாகச் சேர்க்கவும்',
    gallery: 'புகைப்படத் தொகுப்பு',
    camera: 'கேமரா',
    selected: 'தேர்ந்தெடுக்கப்பட்ட படங்கள்',
    noPhotos: 'படங்கள் எதுவும் தேர்வு செய்யப்படவில்லை',
    minPhotos: (n: number) => `குறைந்தது 3 படங்கள் தேவை. ${n}/3`,
    next: 'வயல் விவரங்களுக்கு செல்லவும்',
    back: 'பின்செல்',
    continue: 'தொடரவும்',
    details: 'வயல் விவரங்கள்',
    fieldPhoto: 'வயலின் படம்',
    fieldPhotoDesc: 'வயலின் இந்தப் பகுதியைக் காட்டும் ஒரு படத்தைச் சேர்க்கவும்',
    fieldPhotoError: 'ஒவ்வொரு இடத்திற்கும் வயலின் படத்தைச் சேர்க்கவும்.',
    locationName: 'இடம் / வயல் பகுதி பெயர்',
    locationPlaceholder: 'உதா: வடக்கு வயல்',
    area: 'வயல் பரப்பளவு',
    acres: 'ஏக்கர்',
    hectares: 'ஹெக்டேர்',
    total: 'மொத்த செடிகள்',
    affected: 'பாதிக்கப்பட்ட செடிகள்',
    plantsPlaceholder: 'செடிகளின் எண்ணிக்கையை உள்ளிடவும்',
    stage: 'பயிர் வளர்ச்சி நிலை',
    symptoms: 'காணப்பட்ட அறிகுறிகள்',
    notes: 'கூடுதல் குறிப்புகள்',
    notesPlaceholder: 'நீங்கள் கவனித்ததை எழுதவும்...',
    seedling: 'நாற்று நிலை',
    tillering: 'தூர் விடும் நிலை',
    panicle: 'கதிர் உருவாகும் நிலை',
    flowering: 'பூக்கும் நிலை',
    harvesting: 'அறுவடை',
    yellow: 'மஞ்சள் இலைகள்',
    brown: 'பழுப்பு புள்ளிகள்',
    drying: 'இலை உலர்தல்',
    white: 'வெள்ளை திட்டுகள்',
    wilting: 'செடி வாடுதல்',
    other: 'மற்ற அறிகுறிகள்',
    reviewTitle: 'மதிப்பாய்வு & முடிவுகள்',
    overall: 'மொத்த வயல் மதிப்பீடு',
    totalLocations: 'மொத்த இடங்கள்',
    totalPlantsLabel: 'மொத்த செடிகள்',
    affectedPlantsLabel: 'பாதிக்கப்பட்ட செடிகள்',
    percentage: 'மொத்த பாதிக்கப்பட்ட செடிகளின் சதவீதம்',
    low: 'குறைந்த பாதிப்பு',
    moderate: 'மிதமான பாதிப்பு',
    high: 'அதிக பாதிப்பு',
    lowDesc: 'பாதிக்கப்பட்ட செடிகளின் சதவீதம் குறைவாக உள்ளது. வயலை தொடர்ந்து கண்காணிக்கவும்.',
    moderateDesc: 'சில செடிகள் பாதிக்கப்பட்டுள்ளன. வயலை கவனமாக கண்காணிக்கவும்.',
    highDesc: 'பல செடிகள் பாதிக்கப்பட்டுள்ளன. மேலதிக ஆய்வு மற்றும் விவசாய ஆலோசனை தேவை.',
    edit: 'திருத்து',
    share: 'PDF அறிக்கையை பகிரவும்',
    download: 'PDF அறிக்கையை சேமிக்கவும்',
    visit: 'தன்னார்வலர் வருகையை கோரவும்',
    new: 'புதிய மதிப்பீட்டை தொடங்கவும்',
    warning:
      'இது உள்ளிடப்பட்ட செடிகளின் எண்ணிக்கையை அடிப்படையாகக் கொண்ட ஆரம்ப மதிப்பீடு மட்டுமே. இது AI நோய் கண்டறிதல் அல்ல. விவசாய அதிகாரியிடம் ஆலோசனை பெறவும்.',
    required: 'தேவையான தகவல்',
    photoError: 'ஒவ்வொரு இடத்திற்கும் குறைந்தது 3 நெல் இலை படங்கள் தேவை.',
    nameError: 'ஒவ்வொரு இடத்திற்கும் பெயரை உள்ளிடவும்.',
    areaError: 'ஒவ்வொரு இடத்திற்கும் சரியான பரப்பளவை உள்ளிடவும்.',
    plantError: 'சரியான மொத்த மற்றும் பாதிக்கப்பட்ட செடி எண்ணிக்கையை உள்ளிடவும்.',
    countError: 'பாதிக்கப்பட்ட செடிகளின் எண்ணிக்கை மொத்த எண்ணிக்கையை விட அதிகமாக இருக்க முடியாது.',
    stageError: 'ஒவ்வொரு இடத்திற்கும் வளர்ச்சி நிலையை தேர்வு செய்யவும்.',
    symptomError: 'ஒவ்வொரு இடத்திற்கும் குறைந்தது ஒரு அறிகுறியை தேர்வு செய்யவும்.',
    permission: 'அனுமதி தேவை',
    galleryPermission: 'புகைப்படத் தொகுப்பு அனுமதியை வழங்கவும்.',
    cameraPermission: 'கேமரா அனுமதியை வழங்கவும்.',
    limit: 'பட வரம்பு',
    limitMessage: 'ஒவ்வொரு இடத்திற்கும் அதிகபட்சம் 6 படங்களை சேர்க்கலாம்.',
    error: 'பிழை',
    galleryError: 'புகைப்படத் தொகுப்பைத் திறக்க முடியவில்லை.',
    cameraError: 'கேமராவைத் திறக்க முடியவில்லை.',
    removePhoto: 'படத்தை நீக்கவும்',
    report: 'பல இடங்களுக்கான வயல் மதிப்பீட்டு அறிக்கை',
    date: 'தேதி',
    none: 'இல்லை',
    saved: 'அறிக்கை சேமிக்கப்பட்டது',
    savedMessage: 'PDF அறிக்கை சேமிக்கப்பட்டது.',
    unavailable: 'இந்த சாதனத்தில் பகிர்வு கிடைக்கவில்லை.',
    reportError: 'PDF அறிக்கையை உருவாக்க அல்லது பகிர முடியவில்லை.',
    footer: 'Govi Saviya AI • ஸ்மார்ட் விவசாய உதவி',
  },
};

type Strings = typeof translations.en;

/* Returns a translated error message for the first problem in a location's details, or null. */
function getDetailsError(loc: FieldLocation, t: Strings): string | null {
  const total = Number(loc.totalPlants);
  const affected = Number(loc.affectedPlants);
  if (!loc.fieldPhoto) return t.fieldPhotoError;
  if (!loc.name.trim()) return t.nameError;
  if (!loc.area.trim() || !Number.isFinite(Number(loc.area)) || Number(loc.area) <= 0) return t.areaError;
  if (
    !loc.totalPlants.trim() ||
    !loc.affectedPlants.trim() ||
    !Number.isInteger(total) ||
    !Number.isInteger(affected) ||
    total <= 0 ||
    affected < 0
  ) {
    return t.plantError;
  }
  if (affected > total) return t.countError;
  if (!loc.cropStage) return t.stageError;
  if (loc.symptoms.length === 0) return t.symptomError;
  return null;
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export default function FieldAssessmentScreen({
  language = 'en',
  onRequestVisit,
  handleSafeArea = true,
}: Props) {
  const t: Strings = translations[language];

  const [step, setStep] = useState(1);
  const [locations, setLocations] = useState<FieldLocation[]>(() => [newLocation()]);
  const [activeLocation, setActiveLocation] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const current = locations[activeLocation] ?? locations[0];
  const label = (i: number) => `${t.location} ${String(i + 1).padStart(2, '0')}`;

  const updateLocation = (id: string, fn: (l: FieldLocation) => FieldLocation) =>
    setLocations(prev => prev.map(l => (l.id === id ? fn(l) : l)));
  const patch = (id: string, p: Partial<FieldLocation>) => updateLocation(id, l => ({ ...l, ...p }));

  /* ---------- locations ---------- */

  const addLocation = () => {
    if (locations.length >= MAX_LOCATIONS) {
      Alert.alert(t.locationLimit, t.locationLimitMessage(MAX_LOCATIONS));
      return;
    }
    setLocations(prev => [...prev, newLocation()]);
    setActiveLocation(locations.length);
  };

  const removeLocation = () => {
    if (locations.length === 1) {
      Alert.alert(t.required, t.atLeastOne);
      return;
    }
    const target = current;
    Alert.alert(t.removeLocation, t.removeLocationConfirm, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.removeLocation,
        style: 'destructive',
        onPress: () => {
          setLocations(prev => prev.filter(l => l.id !== target.id));
          setActiveLocation(i => Math.max(0, Math.min(i, locations.length - 2)));
        },
      },
    ]);
  };

  /* ---------- photos ---------- */

  const getImages = async (source: 'gallery' | 'camera', limit: number): Promise<Photo[]> => {
    try {
      if (source === 'gallery') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(t.permission, t.galleryPermission);
          return [];
        }
        const r = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: limit > 1,
          selectionLimit: limit,
          quality: 0.5,
          base64: true,
        });
        return r.canceled ? [] : r.assets.map(toPhoto);
      }
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(t.permission, t.cameraPermission);
        return [];
      }
      const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.5, base64: true });
      return r.canceled ? [] : r.assets.slice(0, 1).map(toPhoto);
    } catch {
      Alert.alert(t.error, source === 'gallery' ? t.galleryError : t.cameraError);
      return [];
    }
  };

  // Step 1 – paddy leaf photos
  const addLeafPhotos = async (source: 'gallery' | 'camera') => {
    const loc = current;
    const room = MAX_PHOTOS - loc.leafPhotos.length;
    if (room <= 0) {
      Alert.alert(t.limit, t.limitMessage);
      return;
    }
    const imgs = await getImages(source, room);
    if (imgs.length === 0) return;
    updateLocation(loc.id, l => ({ ...l, leafPhotos: [...l.leafPhotos, ...imgs].slice(0, MAX_PHOTOS) }));
  };

  const removeLeafPhoto = (index: number) =>
    updateLocation(current.id, l => ({ ...l, leafPhotos: l.leafPhotos.filter((_, i) => i !== index) }));

  // Step 2 – field photo (one per location)
  const setFieldPhoto = async (source: 'gallery' | 'camera') => {
    const loc = current;
    const imgs = await getImages(source, 1);
    if (imgs.length === 0) return;
    patch(loc.id, { fieldPhoto: imgs[0] });
  };

  const toggleSymptom = (symptom: Symptom) =>
    updateLocation(current.id, l => ({
      ...l,
      symptoms: l.symptoms.includes(symptom) ? l.symptoms.filter(s => s !== symptom) : [...l.symptoms, symptom],
    }));

  /* ---------- navigation ---------- */

  const goToDetails = () => {
    const bad = locations.findIndex(l => l.leafPhotos.length < MIN_PHOTOS);
    if (bad !== -1) {
      setActiveLocation(bad);
      Alert.alert(t.required, `${t.photoError} (${label(bad)})`);
      return;
    }
    setActiveLocation(0);
    setStep(2);
  };

  const continueDetails = () => {
    const err = getDetailsError(current, t);
    if (err) {
      Alert.alert(t.required, `${err} (${label(activeLocation)})`);
      return;
    }
    if (activeLocation < locations.length - 1) {
      setActiveLocation(activeLocation + 1);
      return;
    }
    // last location: validate every location before the review
    for (let i = 0; i < locations.length; i++) {
      const e = getDetailsError(locations[i], t);
      if (e) {
        setActiveLocation(i);
        Alert.alert(t.required, `${e} (${label(i)})`);
        return;
      }
    }
    setStep(3);
  };

  const reset = () => {
    setLocations([newLocation()]);
    setActiveLocation(0);
    setStep(1);
  };

  /* ---------- results (computed from all locations) ---------- */

  const summary = useMemo(() => {
    const total = locations.reduce((n, l) => n + (Number(l.totalPlants) || 0), 0);
    const affected = locations.reduce((n, l) => n + (Number(l.affectedPlants) || 0), 0);
    const percentage = total > 0 ? (affected / total) * 100 : 0;
    return { total, affected, percentage, level: getLevel(percentage) };
  }, [locations]);

  const stageLabel = (s: Stage | '') => (s ? t[s] : '-');
  const symptomText = (l: FieldLocation) => l.symptoms.map(s => t[s]).join(', ') || '-';
  const pctOf = (l: FieldLocation) =>
    Number(l.totalPlants) > 0 ? (Number(l.affectedPlants) / Number(l.totalPlants)) * 100 : 0;

  /* ---------- PDF ---------- */

  const buildReportHtml = () => {
    const lc = levelColor[summary.level];
    const sections = locations
      .map((item, index) => {
        const p = pctOf(item);
        const c = levelColor[getLevel(p)];
        const rows = [
          [t.locationName, item.name],
          [t.area, `${item.area} ${t[item.areaUnit]}`],
          [t.totalPlantsLabel, item.totalPlants],
          [t.affectedPlantsLabel, item.affectedPlants],
          [t.stage, stageLabel(item.cropStage)],
          [t.symptoms, symptomText(item)],
          [t.notes, item.notes.trim() || t.none],
        ]
          .map(([l, v]) => `<tr><td>${escapeHtml(l)}</td><td>${escapeHtml(v)}</td></tr>`)
          .join('');
        const fieldImg = item.fieldPhoto?.base64
          ? `<img class="field" src="data:image/jpeg;base64,${item.fieldPhoto.base64}" />`
          : '';
        const leafImgs = item.leafPhotos
          .filter(ph => ph.base64)
          .map(ph => `<img src="data:image/jpeg;base64,${ph.base64}" />`)
          .join('');
        return `<section><h2>${escapeHtml(t.location)} ${index + 1}: ${escapeHtml(item.name)}</h2>
          <div class="p" style="color:${c}">${p.toFixed(1)}% — ${escapeHtml(t[getLevel(p)])}</div>
          ${fieldImg}<table>${rows}</table>
          ${leafImgs ? `<h3>${escapeHtml(t.leafPhotos)}</h3><div class="images">${leafImgs}</div>` : ''}</section>`;
      })
      .join('');

    return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
      body{font-family:-apple-system,Roboto,Arial,sans-serif;color:${colors.text};padding:24px}
      header{background:${colors.primary};color:${colors.surface};padding:18px;border-radius:12px}
      h1{font-size:22px;margin:0} h2{font-size:16px;margin:0 0 8px} h3{font-size:13px;margin:12px 0 6px}
      .result{border:1px solid ${colors.border};border-radius:12px;padding:16px;margin:16px 0}
      .pct{font-size:34px;font-weight:bold;color:${lc}} .level{font-weight:bold;color:${lc}}
      .p{font-weight:bold;font-size:14px;margin-bottom:6px}
      section{border:1px solid ${colors.border};border-radius:12px;padding:14px;margin:14px 0;page-break-inside:avoid}
      table{width:100%;border-collapse:collapse}td{padding:7px;border-bottom:1px solid ${colors.border};font-size:12px}
      td:first-child{color:${colors.textSecondary};width:42%}td:last-child{text-align:right;font-weight:bold}
      .field{width:100%;height:180px;object-fit:cover;border-radius:8px;margin:6px 0}
      .images{display:flex;flex-wrap:wrap;gap:7px}.images img{width:30%;height:100px;object-fit:cover;border-radius:7px}
      .warning{border:1px solid ${colors.warning};padding:12px;border-radius:9px;font-size:12px;line-height:1.5}
      footer{text-align:center;color:${colors.textSecondary};font-size:10px;margin-top:20px}
    </style></head><body>
      <header><h1>${escapeHtml(t.report)}</h1><p>Govi Saviya AI</p></header>
      <p>${escapeHtml(t.date)}: ${new Date().toLocaleDateString()}</p>
      <div class="result"><h2>${escapeHtml(t.overall)}</h2><div class="pct">${summary.percentage.toFixed(1)}%</div>
      <p class="level">${escapeHtml(t[summary.level])}</p>
      <p>${escapeHtml(t.totalLocations)}: ${locations.length} | ${escapeHtml(t.totalPlantsLabel)}: ${summary.total} | ${escapeHtml(t.affectedPlantsLabel)}: ${summary.affected}</p>
      <p>${escapeHtml(t[`${summary.level}Desc` as const])}</p></div>
      ${sections}<p class="warning">${escapeHtml(t.warning)}</p><footer>${escapeHtml(t.footer)}</footer>
    </body></html>`;
  };

  const shareReport = async () => {
    if (sharing || downloading) return;
    setSharing(true);
    try {
      const { uri } = await Print.printToFileAsync({ html: buildReportHtml() });
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(t.error, t.unavailable);
        return;
      }
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t.share });
    } catch {
      Alert.alert(t.error, t.reportError);
    } finally {
      setSharing(false);
    }
  };

  const downloadReport = async () => {
    if (sharing || downloading) return;
    setDownloading(true);
    try {
      const html = buildReportHtml();
      if (Platform.OS === 'android') {
        const perm = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (!perm.granted) return;
        const { base64 } = await Print.printToFileAsync({ html, base64: true });
        if (!base64) throw new Error('PDF data unavailable');
        const fileUri = await FileSystem.StorageAccessFramework.createFileAsync(
          perm.directoryUri,
          `GoviSaviya_Field_Assessment_${new Date().toISOString().slice(0, 10)}`,
          'application/pdf'
        );
        await FileSystem.writeAsStringAsync(fileUri, base64, { encoding: FileSystem.EncodingType.Base64 });
        Alert.alert(t.saved, t.savedMessage);
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t.download });
      }
    } catch {
      Alert.alert(t.error, t.reportError);
    } finally {
      setDownloading(false);
    }
  };

  /* ---------- render ---------- */

  const Wrapper: any = handleSafeArea ? SafeAreaView : View;
  const wrapperProps = handleSafeArea ? { edges: ['top'] } : {};

  const renderTabs = (withAdd: boolean) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.locationTabs}>
      {locations.map((item, index) => {
        const on = activeLocation === index;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => setActiveLocation(index)}
            style={[s.locationTab, on && s.locationTabActive]}
          >
            <Text style={[s.locationTabText, on && { color: C.onPrimary }]}>{label(index)}</Text>
          </Pressable>
        );
      })}
      {withAdd && (
        <Pressable accessibilityRole="button" style={s.addTab} onPress={addLocation}>
          <MaterialCommunityIcons name="plus" size={20} color={C.primary} />
          <Text style={s.secondaryText}>{t.addLocation}</Text>
        </Pressable>
      )}
    </ScrollView>
  );

  const photoButtons = (onPick: (source: 'gallery' | 'camera') => void) => (
    <View style={s.row}>
      <Pressable accessibilityRole="button" style={s.actionButton} onPress={() => onPick('gallery')}>
        <MaterialCommunityIcons name="image-plus" size={20} color={C.onPrimary} />
        <Text style={s.actionText}>{t.gallery}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" style={s.secondaryButton} onPress={() => onPick('camera')}>
        <MaterialCommunityIcons name="camera" size={20} color={C.primary} />
        <Text style={s.secondaryText}>{t.camera}</Text>
      </Pressable>
    </View>
  );

  return (
    <Wrapper style={s.safe} {...wrapperProps}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={s.main}>
            <View style={s.header}>
              <View style={s.headerIcon}>
                <MaterialCommunityIcons name="sprout" size={28} color={C.onPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.headerTitle}>{t.assessment}</Text>
                <Text style={s.headerSub}>{t.subtitle}</Text>
              </View>
            </View>

            {/* Step indicator */}
            <View style={s.steps}>
              {[t.stepLeaf, t.stepDetails, t.stepReview].map((name, index) => {
                const on = step >= index + 1;
                return (
                  <React.Fragment key={index}>
                    <View style={s.stepItem}>
                      <View style={[s.stepCircle, on && s.stepActive]}>
                        {step > index + 1 ? (
                          <MaterialCommunityIcons name="check" size={17} color={C.onPrimary} />
                        ) : (
                          <Text style={[s.stepNumber, on && { color: C.onPrimary }]}>{index + 1}</Text>
                        )}
                      </View>
                      <Text style={[s.stepLabel, on && { color: C.primary }]}>{name}</Text>
                    </View>
                    {index < 2 && <View style={s.stepLine} />}
                  </React.Fragment>
                );
              })}
            </View>

            {/* ============ STEP 1 – PADDY LEAF PHOTOS ONLY ============ */}
            {step === 1 && (
              <>
                <View style={s.sectionHeading}>
                  <MaterialCommunityIcons name="leaf" size={25} color={C.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.sectionTitle}>{t.leafPhotos}</Text>
                    <Text style={s.subText}>{t.leafInstruction}</Text>
                  </View>
                </View>

                {renderTabs(true)}

                <View style={s.card}>
                  <View style={s.cardTop}>
                    <Text style={s.cardTitle}>{label(activeLocation)}</Text>
                    {locations.length > 1 && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t.removeLocation}
                        style={s.iconButton}
                        onPress={removeLocation}
                      >
                        <MaterialCommunityIcons name="delete-outline" size={24} color={C.error} />
                      </Pressable>
                    )}
                  </View>
                  <Text style={s.subText}>{t.uploadDesc}</Text>

                  {photoButtons(addLeafPhotos)}

                  <View style={s.photoHeader}>
                    <Text style={s.cardTitle}>{t.selected}</Text>
                    <Text style={s.count}>
                      {current.leafPhotos.length}/{MAX_PHOTOS}
                    </Text>
                  </View>

                  {current.leafPhotos.length > 0 ? (
                    <View style={s.photoGrid}>
                      {current.leafPhotos.map((photo, index) => (
                        <View key={`${photo.uri}-${index}`} style={s.photoBox}>
                          <Image source={{ uri: photo.uri }} style={s.photo} />
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={t.removePhoto}
                            hitSlop={6}
                            style={s.remove}
                            onPress={() => removeLeafPhoto(index)}
                          >
                            <MaterialCommunityIcons name="close" size={18} color={C.onPrimary} />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <View style={s.empty}>
                      <MaterialCommunityIcons name="image-off-outline" size={30} color={C.muted} />
                      <Text style={s.subText}>{t.noPhotos}</Text>
                    </View>
                  )}

                  <Text style={[s.photoHint, current.leafPhotos.length >= MIN_PHOTOS && { color: C.success }]}>
                    {t.minPhotos(current.leafPhotos.length)}
                  </Text>
                </View>

                <AppButton title={t.next} icon="arrow-forward" onPress={goToDetails} />
              </>
            )}

            {/* ============ STEP 2 – FIELD PHOTO + DETAILS ============ */}
            {step === 2 && (
              <>
                <View style={s.sectionHeading}>
                  <MaterialCommunityIcons name="clipboard-text-outline" size={25} color={C.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.sectionTitle}>{t.details}</Text>
                    <Text style={s.subText}>
                      {t.location} {activeLocation + 1} / {locations.length}
                    </Text>
                  </View>
                </View>

                {renderTabs(false)}

                {/* Field photo */}
                <View style={s.card}>
                  <Text style={s.cardTitle}>{t.fieldPhoto}</Text>
                  <Text style={s.subText}>{t.fieldPhotoDesc}</Text>
                  {current.fieldPhoto ? (
                    <Image source={{ uri: current.fieldPhoto.uri }} style={s.fieldImage} />
                  ) : (
                    <View style={s.empty}>
                      <MaterialCommunityIcons name="image-off-outline" size={30} color={C.muted} />
                      <Text style={s.subText}>{t.noPhotos}</Text>
                    </View>
                  )}
                  {photoButtons(setFieldPhoto)}
                </View>

                {/* Details */}
                <View style={s.card}>
                  <Text style={s.cardTitle}>
                    {label(activeLocation)}
                    {current.name.trim() ? `: ${current.name.trim()}` : ''}
                  </Text>

                  <AppInput
                    label={t.locationName}
                    value={current.name}
                    onChangeText={v => patch(current.id, { name: v })}
                    placeholder={t.locationPlaceholder}
                  />
                  <AppInput
                    label={t.area}
                    value={current.area}
                    onChangeText={v => patch(current.id, { area: v })}
                    placeholder="0.0"
                    keyboardType="decimal-pad"
                  />
                  <View style={s.row}>
                    {(['acres', 'hectares'] as const).map(unit => {
                      const on = current.areaUnit === unit;
                      return (
                        <Pressable
                          key={unit}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: on }}
                          onPress={() => patch(current.id, { areaUnit: unit })}
                          style={[s.unitButton, on && s.unitActive]}
                        >
                          <Text style={[s.unitText, on && { color: C.primary }]}>{t[unit]}</Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={s.divider} />

                  <AppInput
                    label={t.total}
                    value={current.totalPlants}
                    onChangeText={v => patch(current.id, { totalPlants: v })}
                    placeholder={t.plantsPlaceholder}
                    keyboardType="number-pad"
                  />
                  <AppInput
                    label={t.affected}
                    value={current.affectedPlants}
                    onChangeText={v => patch(current.id, { affectedPlants: v })}
                    placeholder={t.plantsPlaceholder}
                    keyboardType="number-pad"
                  />
                  {Number(current.totalPlants) > 0 &&
                    Number(current.affectedPlants) >= 0 &&
                    Number(current.affectedPlants) <= Number(current.totalPlants) && (
                      <View style={s.percentageInfo}>
                        <MaterialCommunityIcons name="chart-donut" size={20} color={C.primary} />
                        <Text style={s.percentageInfoText}>{pctOf(current).toFixed(1)}%</Text>
                      </View>
                    )}

                  <View style={s.divider} />

                  <Text style={s.cardTitle}>{t.stage}</Text>
                  <View style={s.chips}>
                    {stageKeys.map(key => {
                      const on = current.cropStage === key;
                      return (
                        <Pressable
                          key={key}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: on }}
                          onPress={() => patch(current.id, { cropStage: key })}
                          style={[s.chip, on && s.chipActive]}
                        >
                          <Text style={[s.chipText, on && { color: C.onPrimary }]}>{t[key]}</Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={s.divider} />

                  <Text style={s.cardTitle}>{t.symptoms}</Text>
                  <View style={s.symptoms}>
                    {symptomKeys.map(key => {
                      const on = current.symptoms.includes(key);
                      return (
                        <Pressable
                          key={key}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: on }}
                          onPress={() => toggleSymptom(key)}
                          style={[s.symptom, on && s.symptomActive]}
                        >
                          <MaterialCommunityIcons
                            name={on ? 'checkbox-marked-circle' : 'circle-outline'}
                            size={22}
                            color={on ? C.primary : C.muted}
                          />
                          <Text style={s.symptomText}>{t[key]}</Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={s.divider} />

                  <Text style={s.label}>{t.notes}</Text>
                  <TextInput
                    style={[s.input, s.notes]}
                    value={current.notes}
                    onChangeText={v => patch(current.id, { notes: v })}
                    placeholder={t.notesPlaceholder}
                    placeholderTextColor={C.muted}
                    multiline
                    textAlignVertical="top"
                  />
                </View>

                <View style={s.row}>
                  <Pressable
                    accessibilityRole="button"
                    style={s.backButton}
                    onPress={() => (activeLocation > 0 ? setActiveLocation(activeLocation - 1) : setStep(1))}
                  >
                    <MaterialCommunityIcons name="arrow-left" size={20} color={C.primary} />
                    <Text style={s.secondaryText}>{t.back}</Text>
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <AppButton
                      title={activeLocation < locations.length - 1 ? t.continue : t.reviewTitle}
                      icon="arrow-forward"
                      onPress={continueDetails}
                    />
                  </View>
                </View>
              </>
            )}

            {/* ============ STEP 3 – REVIEW & RESULTS ============ */}
            {step === 3 && (
              <>
                <View style={s.sectionHeading}>
                  <MaterialCommunityIcons name="clipboard-check-outline" size={25} color={C.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.sectionTitle}>{t.reviewTitle}</Text>
                    <Text style={s.subText}>
                      {t.totalLocations}: {locations.length}
                    </Text>
                  </View>
                </View>

                {/* Overall result */}
                <View style={s.card}>
                  <Text style={s.cardTitle}>{t.overall}</Text>
                  <Text style={s.subText}>{t.percentage}</Text>
                  <Text style={[s.bigPercentage, { color: levelColor[summary.level] }]}>
                    {summary.percentage.toFixed(1)}%
                  </Text>
                  <View style={s.progressBg}>
                    <View
                      style={[
                        s.progressFill,
                        { width: `${Math.min(summary.percentage, 100)}%`, backgroundColor: levelColor[summary.level] },
                      ]}
                    />
                  </View>
                  <View style={s.levelBox}>
                    <MaterialCommunityIcons name={levelIcon[summary.level]} size={20} color={levelColor[summary.level]} />
                    <Text style={[s.levelText, { color: levelColor[summary.level] }]}>{t[summary.level]}</Text>
                  </View>
                  <Text style={s.resultDescription}>{t[`${summary.level}Desc` as const]}</Text>

                  <View style={s.divider} />
                  {[
                    [t.totalLocations, String(locations.length)],
                    [t.totalPlantsLabel, String(summary.total)],
                    [t.affectedPlantsLabel, String(summary.affected)],
                  ].map(([l, v]) => (
                    <View style={s.summaryRow} key={l}>
                      <Text style={s.summaryLabel}>{l}</Text>
                      <Text style={s.summaryValue}>{v}</Text>
                    </View>
                  ))}
                </View>

                {/* Per-location review */}
                {locations.map((item, index) => {
                  const p = pctOf(item);
                  const lv = getLevel(p);
                  return (
                    <View key={item.id} style={s.card}>
                      <View style={s.cardTop}>
                        <Text style={[s.cardTitle, { flex: 1 }]}>
                          {label(index)}: {item.name || '-'}
                        </Text>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t.edit}
                          style={s.iconButton}
                          onPress={() => {
                            setActiveLocation(index);
                            setStep(2);
                          }}
                        >
                          <MaterialCommunityIcons name="pencil-outline" size={22} color={C.primary} />
                        </Pressable>
                      </View>

                      {item.fieldPhoto && <Image source={{ uri: item.fieldPhoto.uri }} style={s.fieldImage} />}

                      <View style={s.locResult}>
                        <MaterialCommunityIcons name={levelIcon[lv]} size={20} color={levelColor[lv]} />
                        <Text style={[s.levelText, { color: levelColor[lv] }]}>
                          {p.toFixed(1)}% • {t[lv]}
                        </Text>
                      </View>

                      <Text style={s.reviewLine}>
                        {t.area}: {item.area} {t[item.areaUnit]}
                      </Text>
                      <Text style={s.reviewLine}>
                        {t.total}: {item.totalPlants} • {t.affected}: {item.affectedPlants}
                      </Text>
                      <Text style={s.reviewLine}>
                        {t.stage}: {stageLabel(item.cropStage)}
                      </Text>
                      <Text style={s.reviewLine}>
                        {t.symptoms}: {symptomText(item)}
                      </Text>
                      <Text style={s.reviewLine}>
                        {t.notes}: {item.notes.trim() || '-'}
                      </Text>

                      <Text style={s.photoHint}>
                        {t.leafPhotos}: {item.leafPhotos.length}
                      </Text>
                      <View style={s.photoGrid}>
                        {item.leafPhotos.map((photo, i) => (
                          <Image key={`${photo.uri}-${i}`} source={{ uri: photo.uri }} style={s.reviewPhoto} />
                        ))}
                      </View>
                    </View>
                  );
                })}

                <View style={s.warning}>
                  <MaterialCommunityIcons name="information-outline" size={22} color={C.warning} />
                  <Text style={s.warningText}>{t.warning}</Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  style={[s.secondaryButton, (sharing || downloading) && { opacity: 0.6 }]}
                  onPress={shareReport}
                  disabled={sharing || downloading}
                >
                  <MaterialCommunityIcons name="file-pdf-box" size={22} color={C.primary} />
                  <Text style={s.secondaryText}>{t.share}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  style={[s.secondaryButton, (sharing || downloading) && { opacity: 0.6 }]}
                  onPress={downloadReport}
                  disabled={sharing || downloading}
                >
                  <MaterialCommunityIcons name="download" size={22} color={C.primary} />
                  <Text style={s.secondaryText}>{t.download}</Text>
                </Pressable>

                {onRequestVisit && (
                  <Pressable accessibilityRole="button" style={s.actionButton} onPress={onRequestVisit}>
                    <MaterialCommunityIcons name="account-voice" size={21} color={C.onPrimary} />
                    <Text style={s.actionText}>{t.visit}</Text>
                  </Pressable>
                )}

                <Pressable accessibilityRole="button" style={s.backButton} onPress={() => { setActiveLocation(0); setStep(2); }}>
                  <MaterialCommunityIcons name="arrow-left" size={20} color={C.primary} />
                  <Text style={s.secondaryText}>{t.back}</Text>
                </Pressable>

                <Pressable accessibilityRole="button" style={s.button} onPress={reset}>
                  <Text style={s.actionText}>{t.new}</Text>
                  <MaterialCommunityIcons name="refresh" size={20} color={C.onPrimary} />
                </Pressable>
              </>
            )}

            <View style={s.footer}>
              <MaterialCommunityIcons name="sprout" size={18} color={C.secondary} />
              <Text style={s.footerText}>{t.footer}</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Wrapper>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  content: { paddingBottom: 32 },
  main: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  headerIcon: { width: 52, height: 52, borderRadius: 12, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: C.text, fontSize: 24, fontWeight: '700', lineHeight: 34 },
  headerSub: { color: C.muted, fontSize: 14, lineHeight: 22 },

  steps: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  stepItem: { alignItems: 'center', width: 84 },
  stepCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  stepActive: { backgroundColor: C.primary, borderColor: C.primary },
  stepNumber: { color: C.muted, fontWeight: '600', fontSize: 14 },
  stepLabel: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 4, textAlign: 'center' },
  stepLine: { flex: 1, height: 2, backgroundColor: C.border, marginBottom: 28 },

  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  sectionTitle: { color: C.text, fontSize: 18, fontWeight: '600', lineHeight: 28 },
  subText: { color: C.muted, fontSize: 14, lineHeight: 22, marginTop: 2 },

  card: { backgroundColor: C.card, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: C.border, marginBottom: 16 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { color: C.text, fontSize: 18, fontWeight: '600', lineHeight: 28 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },

  locationTabs: { gap: 8, paddingBottom: 12 },
  locationTab: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.card },
  locationTabActive: { backgroundColor: C.primary, borderColor: C.primary },
  locationTabText: { color: C.text, fontSize: 14, fontWeight: '600' },
  addTab: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: C.primary, backgroundColor: C.card2 },

  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  actionButton: { flex: 1, backgroundColor: C.primary, borderRadius: 12, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, paddingHorizontal: 8 },
  actionText: { color: C.onPrimary, fontWeight: '600', fontSize: 16 },
  secondaryButton: { flex: 1, backgroundColor: C.card, borderWidth: 1, borderColor: C.primary, borderRadius: 12, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, paddingHorizontal: 8 },
  secondaryText: { color: C.primary, fontWeight: '600', fontSize: 16 },
  button: { backgroundColor: C.primary, borderRadius: 12, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, paddingHorizontal: 12 },
  backButton: { minHeight: 48, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: C.primary, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12 },

  photoHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 8 },
  count: { color: C.primary, fontWeight: '600', fontSize: 16 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  photoBox: { width: '31%', aspectRatio: 1, borderRadius: 8, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  remove: { position: 'absolute', top: 4, right: 4, backgroundColor: C.error, borderRadius: 16, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  empty: { borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 24, alignItems: 'center', gap: 8, marginTop: 12 },
  photoHint: { color: C.primary, fontSize: 14, fontWeight: '600', lineHeight: 22, marginTop: 12 },
  fieldImage: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12, marginTop: 12, backgroundColor: C.card2 },

  divider: { height: 1, backgroundColor: C.border, marginVertical: 24 },
  unitButton: { flex: 1, minHeight: 44, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  unitActive: { borderColor: C.primary, backgroundColor: C.card2 },
  unitText: { color: C.muted, fontSize: 14 },
  percentageInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.card2, padding: 12, borderRadius: 12, marginTop: 12 },
  percentageInfoText: { color: C.primary, fontWeight: '600', fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { minHeight: 44, justifyContent: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.border, paddingHorizontal: 16, borderRadius: 12 },
  chipActive: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { color: C.text, fontSize: 14 },
  symptoms: { gap: 8, marginTop: 12 },
  symptom: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: C.border },
  symptomActive: { backgroundColor: C.card2, borderColor: C.primary },
  symptomText: { color: C.text, fontSize: 16, flex: 1 },
  label: { color: C.text, fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { minHeight: 48, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, borderRadius: 12, paddingHorizontal: 12, color: C.text, fontSize: 16 },
  notes: { minHeight: 96, paddingTop: 12 },

  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: C.border, paddingVertical: 12, gap: 8 },
  summaryLabel: { color: C.muted, fontSize: 14, flex: 1 },
  summaryValue: { color: C.text, fontWeight: '600', fontSize: 14 },
  reviewLine: { color: C.muted, fontSize: 14, lineHeight: 22, marginTop: 4 },
  reviewPhoto: { width: '31%', aspectRatio: 1, borderRadius: 8 },
  locResult: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },

  bigPercentage: { fontSize: 40, fontWeight: '700', lineHeight: 52, marginTop: 12 },
  progressBg: { width: '100%', height: 10, borderRadius: 8, backgroundColor: C.card2, overflow: 'hidden', marginTop: 12 },
  progressFill: { height: '100%', borderRadius: 8 },
  levelBox: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, backgroundColor: C.card2, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 24, marginTop: 16 },
  levelText: { fontWeight: '600', fontSize: 16 },
  resultDescription: { color: C.muted, fontSize: 16, lineHeight: 26, marginTop: 12 },

  warning: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.warning, padding: 16, borderRadius: 12 },
  warningText: { flex: 1, color: C.text, fontSize: 14, lineHeight: 22 },

  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 24 },
  footerText: { color: C.muted, fontSize: 12, lineHeight: 18 },
});