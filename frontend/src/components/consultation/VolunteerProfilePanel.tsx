import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DISTRICTS } from '@/constants/districts';
import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import { VOLUNTEER_DEMO, type VolunteerSpecialty } from '@/services/volunteerAuthPreview';
import { PROFILE_SPECIALTIES, validateDemoProfile, type ProfileDraft } from '@/services/volunteerAccountDemo';

type Copy = readonly [string,string,string];
type Icon = keyof typeof Ionicons.glyphMap;
type Props = { profile: ProfileDraft; onSave: (value: ProfileDraft) => void };
const ART = require('../../assets/volunteer/volunteer-service-icons.png');
const T = {
  name: ['Demo volunteer', 'ආදර්ශ උපදේශකයා', 'மாதிரி தன்னார்வலர்'],
  unverified: ['Unverified · practice account', 'තහවුරු නොකළ · ආදර්ශ ගිණුම', 'சரிபார்க்கப்படாத · பயிற்சி கணக்கு'],
  verification: ['Qualification verification', 'සුදුසුකම් තහවුරු කිරීම', 'தகுதி சரிபார்ப்பு'],
  verificationBody: ['An authorized administrator must review real qualifications before approving a volunteer. This preview cannot verify or approve anyone.', 'සැබෑ සුදුසුකම් බලයලත් පරිපාලකයෙකු විසින් පරීක්ෂා කළ යුතුය. මෙම ආදර්ශයට අනුමැතියක් හෝ තහවුරු කිරීමක් කළ නොහැක.', 'உண்மையான தகுதிகளை அங்கீகரிக்கும் முன் அதிகாரமுள்ள நிர்வாகி சரிபார்க்க வேண்டும். இந்த மாதிரியில் யாரையும் அங்கீகரிக்க முடியாது.'],
  edit: ['Edit sample profile', 'ආදර්ශ පැතිකඩ සංස්කරණය', 'மாதிரி சுயவிவரத்தைத் திருத்தவும்'],
  personal: ['Profile details', 'පැතිකඩ විස්තර', 'சுயவிவர விவரங்கள்'],
  displayName: ['Sample full name', 'ආදර්ශ සම්පූර්ණ නම', 'மாதிரி முழுப் பெயர்'],
  email: ['Demo login email', 'ආදර්ශ පිවිසුම් ඊමේල්', 'மாதிரி உள்நுழைவு மின்னஞ்சல்'],
  qualification: ['Agricultural qualification', 'කෘෂිකාර්මික සුදුසුකම', 'விவசாயத் தகுதி'],
  experience: ['Years of experience', 'පළපුරුද්ද (වසර)', 'அனுபவ ஆண்டுகள்'],
  specialties: ['Specializations', 'විශේෂ ක්ෂේත්‍ර', 'சிறப்புத் துறைகள்'],
  districts: ['Field visit districts', 'කුඹුරු හමුවීම් දිස්ත්‍රික්ක', 'வயல் வருகை மாவட்டங்கள்'],
  missing: ['Not added', 'එක් කර නැත', 'சேர்க்கப்படவில்லை'],
  disease: ['Paddy diseases', 'වී රෝග', 'நெல் நோய்கள்'],
  nutrition: ['Soil and fertilizer', 'පස හා පොහොර', 'மண் மற்றும் உரம்'],
  pests: ['Pest management', 'පළිබෝධ පාලනය', 'பூச்சி மேலாண்மை'],
  water: ['Irrigation', 'වාරිමාර්ග', 'நீர்ப்பாசனம்'],
  growth: ['Crop management', 'වගා කළමනාකරණය', 'பயிர் மேலாண்மை'],
  general: ['General guidance', 'සාමාන්‍ය උපදෙස්', 'பொது வழிகாட்டல்'],
  certificate: ['Sample certificate', 'ආදර්ශ සහතිකය', 'மாதிரி சான்றிதழ்'],
  choose: ['Choose test image', 'පරීක්ෂණ ඡායාරූපයක් තෝරන්න', 'சோதனைப் படத்தைத் தேர்வுசெய்யவும்'],
  remove: ['Remove image', 'ඡායාරූපය ඉවත් කරන්න', 'படத்தை நீக்கவும்'],
  attached: ['Test image attached · not verified', 'පරීක්ෂණ ඡායාරූපය එක් කර ඇත · තහවුරු කර නැත', 'சோதனைப் படம் இணைக்கப்பட்டது · சரிபார்க்கப்படவில்லை'],
  note: ['Use fictional details and test images only. Changes are kept in this workspace until exit, are not uploaded, and do not change login credentials or service assignments.', 'කල්පිත විස්තර හා පරීක්ෂණ ඡායාරූප පමණක් භාවිත කරන්න. වෙනස්කම් පිටවන තුරු පමණක් පවතී; උඩුගත කිරීමක් හෝ පිවිසුම් හා සේවා වෙනසක් නොවේ.', 'கற்பனை விவரங்கள் மற்றும் சோதனைப் படங்களை மட்டும் பயன்படுத்தவும். வெளியேறும் வரை மாற்றங்கள் இங்கு இருக்கும்; பதிவேற்றமோ உள்நுழைவு அல்லது சேவை ஒதுக்கீடு மாற்றமோ இல்லை.'],
  save: ['Save sample profile', 'ආදර්ශ පැතිකඩ සුරකින්න', 'மாதிரி சுயவிவரத்தைச் சேமிக்கவும்'],
  error: ['Enter a complete sample profile: name, qualification, 0–70 years, at least one specialty and district.', 'නම, සුදුසුකම, වසර 0–70, අවම එක් ක්ෂේත්‍රයක් හා දිස්ත්‍රික්කයක් ඇතුළත් කරන්න.', 'பெயர், தகுதி, 0–70 ஆண்டுகள், குறைந்தது ஒரு சிறப்புத் துறை மற்றும் மாவட்டத்தை உள்ளிடவும்.'],
  pictureError: ['Unable to select sample image.', 'ආදර්ශ ඡායාරූපය තෝරාගත නොහැක.', 'மாதிரி படத்தைத் தேர்ந்தெடுக்க முடியவில்லை.'],
  close: ['Close', 'වසන්න', 'மூடவும்'],
  cancel: ['Cancel', 'අවලංගු කරන්න', 'ரத்துசெய்'],
  discard: ['Discard profile changes?', 'පැතිකඩ වෙනස්කම් ඉවත් කරන්නද?', 'சுயவிவர மாற்றங்களை நீக்கவா?'],
  discardYes: ['Discard', 'ඉවත් කරන්න', 'நீக்கவும்'],
  selected: ['Selected', 'තෝරා ඇත', 'தேர்ந்தெடுக்கப்பட்டது'],
  services: ['Service methods', 'සේවා ක්‍රම', 'சேவை முறைகள்'],
  online: ['Free online consultation', 'නොමිලේ මාර්ගගත උපදේශනය', 'இலவச இணைய ஆலோசனை'],
  visit: ['Field visits · visit fee applies', 'කුඹුරු හමු · ගාස්තුව අදාළයි', 'வயல் வருகை · கட்டணம் உண்டு'],
} as const;
const ICONS: Record<VolunteerSpecialty,Icon> = {
  disease: 'medical-outline', nutrition: 'flask-outline', pests: 'bug-outline',
  water: 'water-outline', growth: 'trending-up-outline', general: 'chatbubbles-outline',
};

function Avatar({ size = 80 }: { size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 3.5, backgroundColor: '#E3E8D7', overflow: 'hidden' }}><Image accessible={false} source={ART} resizeMode="stretch" style={{ position: 'absolute', width: size * 3, height: size * 3, top: -size * 2, left: 0 }}/></View>;
}

export default function VolunteerProfilePanel({ profile, onSave }: Props) {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const tr = (v: Copy) => v[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C, dark), [C, dark]);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>(profile);
  const [showDistricts, setShowDistricts] = useState(false);
  const [picking, setPicking] = useState(false);
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const districtLabel = (codes: string[]) => DISTRICTS.filter(d => codes.includes(d.code)).map(d => d.name[language]).join(', ');
  function begin() {
    setDraft({ ...profile, specialties: [...profile.specialties], districts: [...profile.districts] });
    setShowDistricts(false); setEditing(true);
  }
  function update<K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) {
    setDraft(old => ({ ...old, [key]: value }));
  }
  function close() {
    if (lock.current) return;
    if (JSON.stringify(draft) !== JSON.stringify(profile)) {
      Alert.alert(tr(T.discard), undefined, [{ text: tr(T.cancel), style: 'cancel' }, { text: tr(T.discardYes), style: 'destructive', onPress: () => setEditing(false) }]);
    } else setEditing(false);
  }
  function save() {
    if (lock.current) return;
    try { onSave(validateDemoProfile(draft, DISTRICTS.map(d => d.code))); setEditing(false); }
    catch { Alert.alert(tr(T.error)); }
  }
  async function pick() {
    if (lock.current) return;
    lock.current = true; setPicking(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });
      if (mounted.current && !result.canceled && result.assets[0]?.uri) update('certificateUri', result.assets[0].uri);
    } catch { if (mounted.current) Alert.alert(tr(T.pictureError)); }
    finally { lock.current = false; if (mounted.current) setPicking(false); }
  }
  function detail(label: Copy, value: string) {
    return <View style={{ gap: 3 }}><Text style={s.caption}>{tr(label)}</Text><Text style={s.label}>{value || tr(T.missing)}</Text></View>;
  }
  function textField(label: Copy, key: 'name'|'qualification'|'experience', maxLength: number, keyboard: 'default'|'number-pad' = 'default') {
    return <View style={{ gap: 6 }}><Text style={s.label}>{tr(label)}</Text><TextInput value={draft[key]} onChangeText={v => update(key,v)} keyboardType={keyboard} maxLength={maxLength} style={s.input} placeholder={tr(label)} placeholderTextColor={C.textSecondary}/></View>;
  }
  function toggleSpecialty(key: VolunteerSpecialty) {
    setDraft(old => ({ ...old, specialties: old.specialties.includes(key) ? old.specialties.filter(x => x !== key) : [...old.specialties, key] }));
  }
  function toggleDistrict(code: string) {
    setDraft(old => ({ ...old, districts: old.districts.includes(code) ? old.districts.filter(x => x !== code) : [...old.districts, code] }));
  }
  return <View style={{ gap: 13 }}>
    <LinearGradient colors={['#24563B','#103D2B']} style={s.hero}>
      <Avatar/>
      <Text style={s.heroName}>{profile.name || tr(T.name)}</Text>
      <View style={s.heroBadge}><Ionicons name="shield-outline" size={16} color="#F0D18B"/><Text style={s.heroCaption}>{tr(T.unverified)}</Text></View>
      <Pressable accessibilityRole="button" onPress={begin} style={s.edit}><Ionicons name="create-outline" size={19} color="#FFFFFF"/><Text style={s.editText}>{tr(T.edit)}</Text></Pressable>
    </LinearGradient>
    <View style={s.card}>
      <Text style={s.heading}>{tr(T.personal)}</Text>
      {detail(T.email, VOLUNTEER_DEMO.contact)}
      {detail(T.qualification, profile.qualification)}
      {detail(T.experience, profile.experience)}
      {detail(T.districts, districtLabel(profile.districts))}
    </View>
    <View style={s.card}><Text style={s.heading}>{tr(T.specialties)}</Text><View style={s.tags}>{profile.specialties.map(key => <View key={key} style={s.tag}><Ionicons name={ICONS[key]} size={18} color={C.primary}/><Text style={[s.label, { color: C.primary, flexShrink: 1 }]}>{tr(T[key])}</Text></View>)}</View></View>
    <View style={s.card}>
      <Text style={s.heading}>{tr(T.services)}</Text><View style={s.row}><Ionicons name="chatbubbles-outline" size={21} color={C.primary}/><Text style={[s.label,{flex:1}]}>{tr(T.online)}</Text></View>
      <View style={s.row}><Ionicons name="map-outline" size={21} color={C.error}/><Text style={[s.label,{flex:1}]}>{tr(T.visit)}</Text></View>
    </View>
    <View style={s.card}>
      <View style={s.row}><Ionicons name="shield-checkmark-outline" size={25} color={dark ? '#F0D18B' : '#9A721E'}/><Text style={[s.heading,{flex:1}]}>{tr(T.verification)}</Text></View>
      <Text style={s.caption}>{tr(T.unverified)}</Text>
      <Text style={s.body}>{tr(T.verificationBody)}</Text>
      <Text style={s.label}>{tr(T.certificate)}</Text>
      {profile.certificateUri ? <><Image source={{ uri: profile.certificateUri }} resizeMode="contain" style={s.certificate}/><Text style={s.caption}>{tr(T.attached)}</Text></> : <Text style={s.caption}>{tr(T.missing)}</Text>}
    </View>
    <Modal visible={editing} animationType="fade" presentationStyle="fullScreen" onRequestClose={close}>
      <SafeAreaView edges={['top','bottom','left','right']} style={s.screen}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.header}><Pressable accessibilityRole="button" accessibilityLabel={tr(T.close)} disabled={picking} onPress={close} style={s.close}><Ionicons name="close-outline" size={25} color={C.text}/></Pressable><Text style={[s.heading,{flex:1}]}>{tr(T.edit)}</Text></View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
            <View style={s.card}><Text style={s.caption}>{tr(T.note)}</Text></View>
            <View style={s.card}>{textField(T.displayName,'name',80)}{textField(T.qualification,'qualification',200)}{textField(T.experience,'experience',2,'number-pad')}</View>
            <View style={s.card}><Text style={s.heading}>{tr(T.specialties)}</Text><View style={s.tags}>
              {PROFILE_SPECIALTIES.map(key => { const active = draft.specialties.includes(key); return <Pressable key={key} accessibilityRole="checkbox" accessibilityState={{ checked: active }} style={[s.choice, active && s.active]} onPress={() => toggleSpecialty(key)}><Ionicons name={ICONS[key]} size={21} color={C.primary}/><Text style={[s.label,{flex:1}]}>{tr(T[key])}</Text><Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} color={C.primary} size={18}/></Pressable>; })}
            </View></View>
            <View style={s.card}><Text style={s.heading}>{tr(T.districts)}</Text>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: showDistricts }} onPress={() => setShowDistricts(v => !v)} style={s.outline}><Text style={[s.label,{flex:1}]}>{draft.districts.length} · {tr(T.selected)}</Text><Ionicons name={showDistricts ? 'chevron-up' : 'chevron-down'} size={21} color={C.primary}/></Pressable>
              <Text style={s.caption}>{districtLabel(draft.districts) || tr(T.missing)}</Text>
              {showDistricts && DISTRICTS.map(d => <Pressable key={d.code} accessibilityRole="checkbox" accessibilityState={{ checked: draft.districts.includes(d.code) }} onPress={() => toggleDistrict(d.code)} style={[s.outline,draft.districts.includes(d.code) && s.active]}><Text style={[s.label,{flex:1}]}>{d.name[language]}</Text><Ionicons name={draft.districts.includes(d.code) ? 'checkbox' : 'square-outline'} color={C.primary} size={22}/></Pressable>)}
            </View>
            <View style={s.card}><Text style={s.heading}>{tr(T.certificate)}</Text>
              {draft.certificateUri && <><Image source={{ uri: draft.certificateUri }} resizeMode="contain" style={s.certificate}/><Pressable accessibilityRole="button" onPress={() => update('certificateUri',null)} disabled={picking} style={s.outline}><Ionicons name="trash-outline" size={20} color={C.error}/><Text style={[s.label,{ color:C.error }]}>{tr(T.remove)}</Text></Pressable></>}
              <Pressable accessibilityRole="button" onPress={() => void pick()} disabled={picking} style={[s.outline,picking && {opacity:0.45}]}><Ionicons name="image-outline" size={22} color={C.primary}/><Text style={[s.label,{flex:1}]}>{tr(T.choose)}</Text></Pressable>
            </View>
            <Pressable accessibilityRole="button" onPress={save} disabled={picking} style={[s.primary,picking && {opacity:0.45}]}><Ionicons name="checkmark-circle-outline" color={C.onHeader} size={20}/><Text style={s.primaryText}>{tr(T.save)}</Text></Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  </View>;
}

const styles = (C: ReturnType<typeof useAppTheme>['colors'], _dark: boolean) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  hero: { borderRadius: 23, padding: 21, alignItems: 'center', gap: 10 },
  heroName: { color: '#FFFFFF', fontSize: 23, lineHeight: 31, textAlign: 'center', fontWeight: '900' },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 8, borderRadius: 10, backgroundColor: '#FFFFFF15' },
  heroCaption: { color: '#E7EEDC', fontSize: 12, fontWeight: '700', flexShrink: 1, lineHeight: 18 },
  edit: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, borderRadius: 13, borderWidth: 1, borderColor: '#FFFFFF55' },
  editText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 15, gap: 13 },
  heading: { color: C.text, fontSize: 18, lineHeight: 25, fontWeight: '800' },
  label: { color: C.text, fontSize: 14, lineHeight: 21, fontWeight: '700' },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 18 },
  body: { color: C.text, fontSize: 14, lineHeight: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 9, borderRadius: 12, backgroundColor: C.primaryLight },
  choice: { flexBasis: '46%', flexGrow: 1, minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 6, borderColor: C.border, borderWidth: 1, padding: 8, borderRadius: 12 },
  active: { backgroundColor: C.primaryLight, borderColor: C.primary },
  certificate: { height: 165, width: '100%', borderRadius: 12, backgroundColor: C.background },
  header: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 12, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border },
  close: { height: 44, width: 44, borderRadius: 13, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center' },
  content: { gap: 13, padding: 15, paddingBottom: 25 },
  input: { minHeight: 50, borderWidth: 1, borderColor: C.border, borderRadius: 12, backgroundColor: C.background, color: C.text, padding: 12, fontSize: 15 },
  outline: { minHeight: 47, borderColor: C.border, borderWidth: 1, padding: 10, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  primary: { minHeight: 50, borderRadius: 13, padding: 12, backgroundColor: C.header, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { color: C.onHeader, textAlign: 'center', fontSize: 14, fontWeight: '800', flexShrink: 1 },
});