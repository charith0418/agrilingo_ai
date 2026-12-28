import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { appConfig } from '@/constants/config';
import { DISTRICTS } from '@/constants/districts';
import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import {
  createVolunteerDemoApplication, demoVolunteerLogin, emptyVolunteerDraft,
  validateVolunteerStep, VOLUNTEER_DEMO,
  type VolunteerDraft, type VolunteerError, type VolunteerMode, type VolunteerSpecialty,
} from '@/services/volunteerAuthPreview';

type Copy = readonly [string, string, string];
type Icon = keyof typeof Ionicons.glyphMap;
type Page = 'menu' | 'login' | 'register' | 'status' | 'submitted';
const T = {
  title: ['Volunteer portal', 'ස්වේච්ඡා උපදේශක සේවාව', 'தன்னார்வலர் சேவை'],
  intro: ['Help farmers with agricultural problems.', 'ගොවීන්ගේ වගා ගැටලුවලට සහාය වන්න.', 'விவசாயிகளின் பயிர் பிரச்சினைகளுக்கு உதவுங்கள்.'],
  demo: ['Frontend demo only', 'ඉදිරිපස ආදර්ශය පමණි', 'முன்தள மாதிரி மட்டும்'],
  demoBody: ['Use fictional details and test images only. The draft stays in screen memory; nothing is uploaded or saved as an account. The device image picker may retain a cached image.', 'කල්පිත විස්තර හා පරීක්ෂණ ඡායාරූප පමණක් භාවිත කරන්න. දත්ත තිරයේ මතකයේ පමණි; ගිණුමක් ලෙස යවන්නේ හෝ සුරකින්නේ නැත. උපාංගයේ ඡායාරූප තෝරනය පිටපතක් තබාගත හැක.', 'கற்பனை விவரங்கள் மற்றும் சோதனைப் படங்களை மட்டும் பயன்படுத்தவும். வரைவு திரை நினைவகத்தில் மட்டுமே இருக்கும்; கணக்காகப் பதிவேற்றவோ சேமிக்கவோ இல்லை. சாதனப் படத் தேர்வி தற்காலிக பிரதியை வைத்திருக்கலாம்.'],
  locked: ['Volunteer account service is not connected.', 'ස්වේච්ඡා ගිණුම් සේවාව තවම සම්බන්ධ නැත.', 'தன்னார்வலர் கணக்கு சேவை இன்னும் இணைக்கப்படவில்லை.'],
  login: ['Volunteer sign in', 'ස්වේච්ඡා උපදේශක පිවිසුම', 'தன்னார்வலர் உள்நுழைவு'],
  register: ['Become a volunteer', 'ස්වේච්ඡා උපදේශකයෙකු වන්න', 'தன்னார்வலராக இணைக'],
  status: ['Check application status', 'අයදුම්පතේ තත්ත්වය බලන්න', 'விண்ணப்ப நிலையைப் பாருங்கள்'],
  change: ['Change account type', 'ගිණුම් වර්ගය මාරු කරන්න', 'கணக்கு வகையை மாற்றவும்'],
  back: ['Back', 'ආපසු', 'பின்'],
  next: ['Continue', 'ඉදිරියට යන්න', 'தொடரவும்'],
  account: ['Account', 'ගිණුම', 'கணக்கு'],
  qualifications: ['Qualifications', 'සුදුසුකම්', 'தகுதிகள்'],
  services: ['Services', 'සේවා', 'சேவைகள்'],
  review: ['Review', 'පරීක්ෂා කරන්න', 'மீளாய்வு'],
  name: ['Full name', 'සම්පූර්ණ නම', 'முழுப் பெயர்'],
  contact: ['Email or mobile number', 'විද්‍යුත් තැපෑල හෝ දුරකථන අංකය', 'மின்னஞ்சல் அல்லது கைபேசி எண்'],
  password: ['Test password', 'පරීක්ෂණ මුරපදය', 'சோதனை கடவுச்சொல்'],
  confirmPassword: ['Confirm test password', 'පරීක්ෂණ මුරපදය තහවුරු කරන්න', 'சோதனை கடவுச்சொல்லை உறுதிசெய்க'],
  passwordHelp: ['Use at least 8 characters, including letters and numbers. Do not use your real password.', 'අකුරු හා ඉලක්කම් ඇතුළුව අවම වශයෙන් අක්ෂර 8ක් යොදන්න. සැබෑ මුරපදය භාවිත නොකරන්න.', 'எழுத்துக்கள் மற்றும் எண்கள் உட்பட குறைந்தது 8 எழுத்துகளைப் பயன்படுத்தவும். உண்மையான கடவுச்சொல்லைப் பயன்படுத்த வேண்டாம்.'],
  qualification: ['Agricultural qualification or training', 'කෘෂිකාර්මික සුදුසුකම හෝ පුහුණුව', 'விவசாயத் தகுதி அல்லது பயிற்சி'],
  experience: ['Years of experience', 'පළපුරුද්ද (වසර)', 'அனுபவ ஆண்டுகள்'],
  photo: ['Attach sample certificate image (optional)', 'ආදර්ශ සහතික ඡායාරූපය එක් කරන්න (විකල්ප)', 'மாதிரி சான்றிதழ் படம் இணைக்கவும் (விருப்பம்)'],
  choosePhoto: ['Choose test image', 'පරීක්ෂණ ඡායාරූපය තෝරන්න', 'சோதனைப் படத்தைத் தேர்ந்தெடுக்கவும்'],
  removePhoto: ['Remove image', 'ඡායාරූපය ඉවත් කරන්න', 'படத்தை நீக்கவும்'],
  photoError: ['Could not open the image picker.', 'ඡායාරූප තෝරනය විවෘත කළ නොහැක.', 'படத் தேர்வைத் திறக்க முடியவில்லை.'],
  specialties: ['What can you help with?', 'ඔබට සහාය විය හැකි ක්ෂේත්‍ර', 'எதில் உதவ முடியும்?'],
  mode: ['How can you help farmers?', 'ගොවීන්ට සහාය විය හැක්කේ කෙසේද?', 'எவ்வாறு விவசாயிகளுக்கு உதவ முடியும்?'],
  remote: ['Online consultation', 'මාර්ගගත උපදේශනය', 'இணைய ஆலோசனை'],
  visit: ['Field visits', 'කුඹුරු හමුවීම්', 'வயல் பார்வைகள்'],
  both: ['Both services', 'සේවා දෙකම', 'இரு சேவைகளும்'],
  districts: ['Service districts for field visits', 'කුඹුරු හමුවීම් සඳහා දිස්ත්‍රික්ක', 'வயல் பார்வைக்கான மாவட்டங்கள்'],
  chooseDistrict: ['Choose districts', 'දිස්ත්‍රික්ක තෝරන්න', 'மாவட்டங்களைத் தேர்ந்தெடுக்கவும்'],
  done: ['Done', 'හරි', 'முடிந்தது'],
  submit: ['Submit sample application', 'ආදර්ශ අයදුම්පත යවන්න', 'மாதிரி விண்ணப்பத்தைச் சமர்ப்பிக்கவும்'],
  submitted: ['Sample application created', 'ආදර්ශ අයදුම්පත සකස් විය', 'மாதிரி விண்ணப்பம் உருவாக்கப்பட்டது'],
  reference: ['Application reference', 'අයදුම්පත් අංකය', 'விண்ணப்ப இலக்கம்'],
  pending: ['Pending verification — sample', 'තහවුරු කිරීම බලාපොරොත්තුවෙන් — ආදර්ශය', 'சரிபார்ப்பு நிலுவையில் — மாதிரி'],
  pendingHelp: ['A real administrator would review qualifications before granting access. No real application has been submitted.', 'සැබෑ පරිපාලකයෙකු ප්‍රවේශය ලබාදීමට පෙර සුදුසුකම් පරීක්ෂා කරනු ඇත. සැබෑ අයදුම්පතක් යවා නැත.', 'உண்மையான நிர்வாகி அணுகலை வழங்கும் முன் தகுதிகளைச் சரிபார்ப்பார். உண்மையான விண்ணப்பம் அனுப்பப்படவில்லை.'],
  refHelp: ['The reference remains available only while this volunteer screen is open. You can also try the built-in sample reference.', 'යොමු අංකය මෙම තිරය විවෘතව ඇති තාක් පමණක් තිබේ. ඇතුළත් ආදර්ශ අංකයද භාවිත කළ හැක.', 'இந்தத் திரை திறந்திருக்கும் வரை மட்டுமே குறிப்பு எண் இருக்கும். உள்ளமைந்த மாதிரி எண்ணையும் பயன்படுத்தலாம்.'],
  sampleRef: ['Use sample reference', 'ආදර්ශ අංකය භාවිත කරන්න', 'மாதிரி எண்ணைப் பயன்படுத்தவும்'],
  check: ['Check status', 'තත්ත්වය බලන්න', 'நிலையைப் பார்க்கவும்'],
  missing: ['No matching sample reference was found.', 'ගැළපෙන ආදර්ශ අංකයක් හමු නොවීය.', 'பொருந்தும் மாதிரி எண் கிடைக்கவில்லை.'],
  useDemo: ['Fill demo credentials', 'ආදර්ශ පිවිසුම් විස්තර යොදන්න', 'மாதிரி உள்நுழைவு விவரங்களை நிரப்பவும்'],
  signIn: ['Sign in to preview', 'ආදර්ශයට පිවිසෙන්න', 'மாதிரியில் உள்நுழையவும்'],
  invalidLogin: ['Use the displayed demo credentials. Real volunteer authentication is not connected.', 'පෙන්වා ඇති ආදර්ශ පිවිසුම් විස්තර භාවිත කරන්න. සැබෑ ස්වේච්ඡා පිවිසුම සම්බන්ධ කර නැත.', 'காட்டப்பட்ட மாதிரி விவரங்களைப் பயன்படுத்தவும். உண்மையான தன்னார்வலர் உள்நுழைவு இணைக்கப்படவில்லை.'],
  exitPreview: ['Return to volunteer portal', 'ස්වේච්ඡා සේවාවට ආපසු', 'தன்னார்வலர் சேவைக்குத் திரும்பவும்'],
  error: ['Please complete the required information.', 'අවශ්‍ය විස්තර සම්පූර්ණ කරන්න.', 'தேவையான தகவல்களை நிறைவு செய்யவும்.'],
} as const;

const ERRORS: Record<VolunteerError, Copy> = {
  name: ['Enter a sample full name.', 'ආදර්ශ සම්පූර්ණ නමක් ඇතුළත් කරන්න.', 'மாதிரி முழுப் பெயரை உள்ளிடவும்.'],
  contact: ['Enter a test email or valid Sri Lankan mobile format.', 'ආදර්ශ ඊමේල් හෝ ශ්‍රී ලංකා ජංගම අංක ආකෘතියක් යොදන්න.', 'சோதனை மின்னஞ்சல் அல்லது இலங்கை கைபேசி வடிவத்தை உள்ளிடவும்.'],
  password: T.passwordHelp,
  confirmPassword: ['Passwords must match.', 'මුරපද සමාන විය යුතුය.', 'கடவுச்சொற்கள் பொருந்த வேண்டும்.'],
  qualification: ['Enter a sample qualification.', 'ආදර්ශ සුදුසුකමක් ඇතුළත් කරන්න.', 'மாதிரி தகுதியை உள்ளிடவும்.'],
  experience: ['Enter years from 0 to 70.', 'වසර 0 සිට 70 දක්වා යොදන්න.', '0 முதல் 70 ஆண்டுகள் வரை உள்ளிடவும்.'],
  specialties: ['Choose at least one specialty.', 'අවම වශයෙන් එක් ක්ෂේත්‍රයක් තෝරන්න.', 'குறைந்தது ஒரு சிறப்புத் துறையைத் தேர்ந்தெடுக்கவும்.'],
  districts: ['Choose a district for field visits.', 'කුඹුරු හමුවීම් සඳහා දිස්ත්‍රික්කයක් තෝරන්න.', 'வயல் பார்வைக்கு ஒரு மாவட்டத்தைத் தேர்ந்தெடுக்கவும்.'],
  mode: ['Choose how you can help.', 'සහාය ලබාදෙන ආකාරය තෝරන්න.', 'உதவி வழங்கும் முறையைத் தேர்ந்தெடுக்கவும்.'],
};

const SPECIALTIES: Record<VolunteerSpecialty, { label: Copy; icon: Icon }> = {
  disease: { label: ['Paddy diseases', 'වී රෝග', 'நெல் நோய்கள்'], icon: 'medical-outline' },
  nutrition: { label: ['Soil & fertilizer', 'පස හා පොහොර', 'மண் மற்றும் உரம்'], icon: 'flask-outline' },
  pests: { label: ['Pest management', 'පළිබෝධ පාලනය', 'பூச்சி மேலாண்மை'], icon: 'bug-outline' },
  water: { label: ['Irrigation', 'වාරිමාර්ග', 'நீர்ப்பாசனம்'], icon: 'water-outline' },
  growth: { label: ['Crop management', 'වගා කළමනාකරණය', 'பயிர் மேலாண்மை'], icon: 'trending-up-outline' },
  general: { label: ['General guidance', 'සාමාන්‍ය උපදෙස්', 'பொது வழிகாட்டல்'], icon: 'chatbubbles-outline' },
};

export default function VolunteerEntryFlow({ onChangeRole, onOpenWorkspace }: { onChangeRole: () => void; onOpenWorkspace: () => void }) {
  const { colors: C } = useAppTheme();
  const { language } = useTranslation();
  const tr = (copy: Copy) => copy[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C), [C]);
  const enabled = __DEV__ && appConfig.useMockApi;
  const [page, setPage] = useState<Page>('menu');
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(emptyVolunteerDraft);
  const [error, setError] = useState<VolunteerError | null>(null);
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [districtOpen, setDistrictOpen] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoLock = useRef(false);
  const submittedLock = useRef(false);
  const [application, setApplication] = useState<{ reference: string; status: 'pending' } | null>(null);
  const [reference, setReference] = useState('');
  const [statusResult, setStatusResult] = useState<'pending' | 'missing' | null>(null);

  function update<K extends keyof VolunteerDraft>(key: K, value: VolunteerDraft[K]) {
    setDraft(old => ({ ...old, [key]: value }));
    setError(null);
  }

  function toMenu() {
    if (photoLock.current) return;
    setDraft(emptyVolunteerDraft()); setContact(''); setPassword('');
    setLoginError(false); setPasswordVisible(false); setError(null);
    setStep(0); setDistrictOpen(false); setPage('menu');
  }

  function beginRegistration() {
    if (!enabled) return;
    setDraft(emptyVolunteerDraft()); setError(null); setStep(0);
    submittedLock.current = false; setPage('register');
  }

  function openStatus(ref = '') {
    setReference(ref); setStatusResult(null); setPage('status');
  }

  function nextStep() {
    const problem = validateVolunteerStep(draft, step);
    if (problem) { setError(problem); return; }
    if (step < 3) { setStep(step + 1); setDistrictOpen(false); setError(null); }
  }

  function submit() {
    if (!enabled || submittedLock.current || photoBusy) return;
    for (let i = 0; i < 3; i++) {
      const problem = validateVolunteerStep(draft, i);
      if (problem) { setStep(i); setError(problem); return; }
    }
    submittedLock.current = true;
    try {
      const result = createVolunteerDemoApplication(draft);
      setApplication(result); setReference(result.reference);
      setDraft(emptyVolunteerDraft()); setError(null);
      setPage('submitted');
    } catch {
      submittedLock.current = false;
      Alert.alert(tr(T.error));
    }
  }

  async function pickPhoto() {
    if (!enabled || photoLock.current) return;
    photoLock.current = true; setPhotoBusy(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5, exif: false });
      if (!result.canceled && result.assets[0]?.uri) update('samplePhotoUri', result.assets[0].uri);
    } catch { Alert.alert(tr(T.photoError)); }
    finally { photoLock.current = false; setPhotoBusy(false); }
  }

  function action(label: Copy, icon: Icon, press: () => void, outline = false, disabled = false) {
    return (
      <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={press}
        style={({ pressed }) => [s.button, outline && s.outline, (pressed || disabled) && { opacity: 0.5 }]}>
        <Ionicons name={icon} size={22} color={outline ? C.primary : C.onHeader} />
        <Text style={[s.buttonText, outline && { color: C.primary }]}>{tr(label)}</Text>
      </Pressable>
    );
  }

  function field(label: Copy, value: string, change: (text: string) => void,
    options: { secret?: boolean; numeric?: boolean; contact?: boolean; max?: number } = {}) {
    return (
      <View style={{ gap: 6 }}>
        <Text style={s.label}>{tr(label)}</Text>
        <View style={s.fieldRow}>
          <TextInput accessibilityLabel={tr(label)} value={value} onChangeText={change}
            style={s.input} secureTextEntry={options.secret && !passwordVisible}
            autoCapitalize={options.secret || options.contact ? 'none' : 'sentences'}
            autoCorrect={!options.secret && !options.contact}
            keyboardType={options.numeric ? 'number-pad' : 'default'}
            maxLength={options.max ?? 100} placeholder={tr(label)} placeholderTextColor={C.textSecondary} />
          {options.secret && <Pressable accessibilityRole="button" accessibilityLabel={passwordVisible ? (language === 'si' ? 'සඟවන්න' : language === 'ta' ? 'மறை' : 'Hide password') : (language === 'si' ? 'පෙන්වන්න' : language === 'ta' ? 'காட்டு' : 'Show password')}
            onPress={() => setPasswordVisible(v => !v)} style={s.eye}>
            <Ionicons name={passwordVisible ? 'eye-off-outline' : 'eye-outline'} size={22} color={C.textSecondary} />
          </Pressable>}
        </View>
      </View>
    );
  }

  function choice(label: Copy, icon: Icon, selected: boolean, onPress: () => void, radio = false) {
    return (
      <Pressable accessibilityRole={radio ? 'radio' : 'checkbox'} accessibilityState={{ checked: selected }} onPress={onPress}
        style={[s.choice, selected && { borderColor: C.primary, backgroundColor: C.primaryLight }]}>
        <Ionicons name={icon} size={23} color={C.primary} />
        <Text style={[s.label, { flex: 1 }]}>{tr(label)}</Text>
        <Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={21} color={selected ? C.primary : C.textSecondary} />
      </Pressable>
    );
  }

  function details(label: Copy, content: string) {
    return <View style={s.reviewRow}><Text style={s.caption}>{tr(label)}</Text><Text style={s.label}>{content}</Text></View>;
  }

  function checkReference() {
    const ref = reference.trim().toUpperCase();
    setStatusResult(ref === VOLUNTEER_DEMO.reference || (application && ref === application.reference) ? 'pending' : 'missing');
  }

  return (
    <View style={s.container}>
      <View style={s.notice}>
        <Ionicons name="information-circle-outline" size={24} color={C.primary} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.label}>{tr(enabled ? T.demo : T.locked)}</Text>
          {enabled && <Text style={s.caption}>{tr(T.demoBody)}</Text>}
        </View>
      </View>
      {!enabled ? action(T.change, 'swap-horizontal-outline', onChangeRole) : (
        <>
          {page === 'menu' && <>
            <Text style={s.heading}>{tr(T.title)}</Text>
            <Text style={s.body}>{tr(T.intro)}</Text>
            {action(T.login, 'log-in-outline', () => setPage('login'))}
            {action(T.register, 'person-add-outline', beginRegistration, true)}
            {action(T.status, 'document-text-outline', () => openStatus(), true)}
            {action(T.change, 'swap-horizontal-outline', onChangeRole, true)}
          </>}
          {page === 'login' && <>
            <Text style={s.heading}>{tr(T.login)}</Text>
            <View style={s.card}>
              <Text style={s.label}>{VOLUNTEER_DEMO.contact}</Text>
              <Text style={s.body}>{VOLUNTEER_DEMO.password}</Text>
              {action(T.useDemo, 'clipboard-outline', () => { setContact(VOLUNTEER_DEMO.contact); setPassword(VOLUNTEER_DEMO.password); setLoginError(false); }, true)}
            </View>
            {field(T.contact, contact, v => { setContact(v); setLoginError(false); }, { contact: true })}
            {field(T.password, password, v => { setPassword(v); setLoginError(false); }, { secret: true })}
            {loginError && <Text style={s.error}>{tr(T.invalidLogin)}</Text>}
            {action(T.signIn, 'log-in-outline', () => {
              if (!demoVolunteerLogin(contact, password)) { setLoginError(true); return; }
              setContact(''); setPassword(''); setPasswordVisible(false); onOpenWorkspace();
            })}
            {action(T.register, 'person-add-outline', beginRegistration, true)}
            {action(T.back, 'arrow-back', toMenu, true)}
          </>}
          {page === 'register' && <>
            <Text style={s.heading}>{tr(T.register)}</Text>
            <View style={s.progress}>
              {([T.account, T.qualifications, T.services, T.review] as const).map((label, i) => (
                <View key={i} style={s.progressItem}>
                  <View style={[s.step, { backgroundColor: i <= step ? C.header : C.surface }]}>
                    <Text style={[s.stepNumber, { color: i <= step ? C.onHeader : C.textSecondary }]}>{i < step ? '✓' : i + 1}</Text>
                  </View>
                  <Text style={s.stepLabel}>{tr(label)}</Text>
                </View>
              ))}
            </View>
            {step === 0 && <>
              {field(T.name, draft.name, v => update('name', v))}
              {field(T.contact, draft.contact, v => update('contact', v), { contact: true })}
              {field(T.password, draft.password, v => update('password', v), { secret: true })}
              <Text style={s.caption}>{tr(T.passwordHelp)}</Text>
              {field(T.confirmPassword, draft.confirmPassword, v => update('confirmPassword', v), { secret: true })}
            </>}
            {step === 1 && <>
              {field(T.qualification, draft.qualification, v => update('qualification', v))}
              {field(T.experience, draft.experience, v => update('experience', v), { numeric: true, max: 2 })}
              <Text style={s.label}>{tr(T.photo)}</Text>
              {draft.samplePhotoUri && <Image accessible={false} source={{ uri: draft.samplePhotoUri }} style={s.photo} resizeMode="contain" />}
              {photoBusy && <ActivityIndicator color={C.primary} />}
              {action(T.choosePhoto, 'image-outline', () => void pickPhoto(), true, photoBusy)}
              {draft.samplePhotoUri && action(T.removePhoto, 'trash-outline', () => update('samplePhotoUri', null), true, photoBusy)}
            </>}
            {step === 2 && <>
              <Text style={s.label}>{tr(T.specialties)}</Text>
              <View style={s.grid}>
                {(Object.keys(SPECIALTIES) as VolunteerSpecialty[]).map(key => {
                  const active = draft.specialties.includes(key);
                  return (
                    <Pressable key={key} accessibilityRole="checkbox" accessibilityState={{ checked: active }}
                      style={[s.tile, active && { borderColor: C.primary, backgroundColor: C.primaryLight }]}
                      onPress={() => update('specialties', active ? draft.specialties.filter(v => v !== key) : [...draft.specialties, key])}>
                      <View style={s.tileIcons}>
                        <Ionicons name={SPECIALTIES[key].icon} size={27} color={C.primary} />
                        <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={21} color={active ? C.primary : C.textSecondary}/>
                      </View>
                      <Text style={s.label}>{tr(SPECIALTIES[key].label)}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={s.label}>{tr(T.mode)}</Text>
              {(['remote', 'visit', 'both'] as VolunteerMode[]).map(mode => <View key={mode}>{choice(T[mode], mode === 'remote' ? 'chatbubbles-outline' : mode === 'visit' ? 'map-outline' : 'people-outline', draft.mode === mode, () => update('mode', mode), true)}</View>)}
              {draft.mode !== null && draft.mode !== 'remote' && <>
                <Text style={s.label}>{tr(T.districts)}</Text>
                <Text style={s.body}>{DISTRICTS.filter(d => draft.districts.includes(d.code)).map(d => d.name[language]).join(', ')}</Text>
                {action(districtOpen ? T.done : T.chooseDistrict, 'location-outline', () => setDistrictOpen(v => !v), true)}
                {districtOpen && <View style={s.card}>{DISTRICTS.map(d => (
                  <Pressable key={d.code} accessibilityRole="checkbox" accessibilityState={{ checked: draft.districts.includes(d.code) }}
                    style={s.choice} onPress={() => update('districts', draft.districts.includes(d.code) ? draft.districts.filter(v => v !== d.code) : [...draft.districts, d.code])}>
                    <Text style={[s.label, { flex: 1 }]}>{d.name[language]}</Text>
                    <Ionicons name={draft.districts.includes(d.code) ? 'checkbox' : 'square-outline'} size={22} color={C.primary} />
                  </Pressable>
                ))}</View>}
              </>}
            </>}
            {step === 3 && <View style={s.card}>
              {details(T.name, draft.name)}
              {details(T.contact, draft.contact)}
              {details(T.qualification, draft.qualification)}
              {details(T.experience, draft.experience)}
              {details(T.specialties, draft.specialties.map(k => tr(SPECIALTIES[k].label)).join(', '))}
              {draft.mode && details(T.mode, tr(T[draft.mode]))}
              {draft.mode !== 'remote' && details(T.districts, DISTRICTS.filter(d => draft.districts.includes(d.code)).map(d => d.name[language]).join(', '))}
              <Text style={s.caption}>{tr(T.pendingHelp)}</Text>
            </View>}
            {error && <Text style={s.error}>{tr(ERRORS[error])}</Text>}
            {step < 3 ? action(T.next, 'arrow-forward', nextStep, false, photoBusy) : action(T.submit, 'send-outline', submit, false, photoBusy)}
            {action(T.back, 'arrow-back', () => { if (photoBusy) return; if (step === 0) toMenu(); else { setStep(step - 1); setError(null); setDistrictOpen(false); } }, true, photoBusy)}
          </>}
          {page === 'submitted' && application && <>
            <View style={s.success}><Ionicons name="checkmark-circle" size={58} color={C.primary} /><Text style={s.heading}>{tr(T.submitted)}</Text></View>
            <View style={s.card}>{details(T.reference, application.reference)}<Text style={s.label}>{tr(T.pending)}</Text><Text style={s.body}>{tr(T.pendingHelp)}</Text><Text style={s.caption}>{tr(T.refHelp)}</Text></View>
            {action(T.status, 'document-text-outline', () => openStatus(application.reference))}
            {action(T.exitPreview, 'arrow-back', toMenu, true)}
          </>}
          {page === 'status' && <>
            <Text style={s.heading}>{tr(T.status)}</Text>
            {field(T.reference, reference, v => { setReference(v); setStatusResult(null); }, { contact: true })}
            {action(T.sampleRef, 'clipboard-outline', () => { setReference(VOLUNTEER_DEMO.reference); setStatusResult(null); }, true)}
            {action(T.check, 'search-outline', checkReference)}
            {statusResult === 'pending' && <View style={s.card}><Text style={s.label}>{tr(T.pending)}</Text><Text style={s.body}>{tr(T.pendingHelp)}</Text></View>}
            {statusResult === 'missing' && <Text style={s.error}>{tr(T.missing)}</Text>}
            {action(T.back, 'arrow-back', toMenu, true)}
          </>}
        </>
      )}
    </View>
  );
}

const styles = (C: ReturnType<typeof useAppTheme>['colors']) => StyleSheet.create({
  container: { gap: 13 },
  heading: { color: C.text, fontSize: 23, lineHeight: 31, fontWeight: '900', textAlign: 'center' },
  label: { color: C.text, fontSize: 15, fontWeight: '700', lineHeight: 22 },
  body: { color: C.textSecondary, fontSize: 14, lineHeight: 21 },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 18 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 13, backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 15 },
  card: { backgroundColor: C.surface, borderRadius: 16, padding: 14, gap: 12, borderColor: C.border, borderWidth: 1 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 13, minHeight: 52, borderRadius: 13, backgroundColor: C.header },
  outline: { backgroundColor: C.surface, borderColor: C.border, borderWidth: 1 },
  buttonText: { fontSize: 15, fontWeight: '800', textAlign: 'center', flexShrink: 1, color: C.onHeader, lineHeight: 22 },
  fieldRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, borderRadius: 13, minHeight: 52 },
  input: { flex: 1, minHeight: 50, color: C.text, fontSize: 16, paddingHorizontal: 13, paddingVertical: 10 },
  eye: { padding: 14 },
  error: { color: C.error, fontSize: 13, lineHeight: 20, fontWeight: '700' },
  progress: { flexDirection: 'row', gap: 5, paddingVertical: 8 },
  progressItem: { flex: 1, alignItems: 'center', gap: 5 },
  step: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },
  stepNumber: { fontSize: 15, fontWeight: '800' },
  stepLabel: { color: C.textSecondary, fontSize: 11, lineHeight: 16, textAlign: 'center' },
  choice: { borderColor: C.border, borderWidth: 1, borderRadius: 12, padding: 11, gap: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, minHeight: 52 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { flexBasis: '46%', flexGrow: 1, minHeight: 91, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 13, padding: 12, gap: 10 },
  tileIcons: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  photo: { width: '100%', height: 150, borderRadius: 13, backgroundColor: C.surface },
  reviewRow: { gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: C.border },
  success: { alignItems: 'center', gap: 10, paddingVertical: 12 },
});