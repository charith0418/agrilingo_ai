import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAppTheme, type ThemeColors } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import { getFieldLocationSuggestions, searchTowns, type FieldLocation, type FieldPin } from '@/services/locationService';

type Props = { value: FieldLocation; onChange: (value: FieldLocation) => void };
const COPY = {
  title: ['Field location', 'කෙත්බිමේ ස්ථානය', 'வயல் இடம்'],
  gps: ['Use current location', 'දැනට සිටින ස්ථානය භාවිත කරන්න', 'தற்போதைய இடத்தைப் பயன்படுத்து'],
  gpsHelp: ['Use GPS only when you are at the field, or select a town below.', 'කෙත්බිමේ සිටින විට GPS භාවිත කරන්න, නැතිනම් පහතින් නගරය තෝරන්න.', 'வயலில் இருக்கும்போது GPS பயன்படுத்தவும் அல்லது கீழே ஊரைத் தேர்வு செய்யவும்.'],
  searching: ['Finding your location…', 'ස්ථානය සොයමින්…', 'இடத்தைத் தேடுகிறது…'],
  search: ['Search town or village', 'නගරය හෝ ගම සොයන්න', 'ஊர் அல்லது கிராமத்தைத் தேடு'],
  suggested: ['Location suggestions', 'ස්ථාන යෝජනා', 'இடப் பரிந்துரைகள்'],
  detected: ['GPS locality', 'GPS ස්ථානය', 'GPS இடம்'],
  directory: ['Town directory', 'නගර ලැයිස්තුව', 'ஊர் பட்டியல்'],
  custom: ['Use entered town', 'ඇතුළත් කළ නගරය භාවිත කරන්න', 'உள்ளிட்ட ஊரைப் பயன்படுத்து'],
  selected: ['Selected town', 'තෝරාගත් නගරය', 'தேர்ந்தெடுத்த ஊர்'],
  change: ['Change', 'වෙනස් කරන්න', 'மாற்று'],
  denied: ['Location permission was not granted. Search or enter your town instead.', 'ස්ථාන අවසරය ලබාදී නැත. නගරය සොයන්න හෝ ඇතුළත් කරන්න.', 'இட அனுமதி வழங்கப்படவில்லை. ஊரைத் தேடவும் அல்லது உள்ளிடவும்.'],
  unavailable: ['GPS is unavailable. You can still select or enter your town.', 'GPS ලබාගත නොහැක. නගරය තෝරන්න හෝ ඇතුළත් කරන්න.', 'GPS கிடைக்கவில்லை. ஊரைத் தேர்வு செய்யலாம் அல்லது உள்ளிடலாம்.'],
  noAddress: ['GPS position found. Select or enter the town manually.', 'GPS ස්ථානය හමු විය. නගරය තෝරන්න හෝ ඇතුළත් කරන්න.', 'GPS இடம் கிடைத்தது. ஊரைத் தேர்வு செய்யவும் அல்லது உள்ளிடவும்.'],
  confirm: ['I am at my paddy field — use this position', 'මම කෙත්බිමේ සිටිමි — මෙම ස්ථානය භාවිත කරන්න', 'நான் நெல் வயலில் இருக்கிறேன் — இந்த இடத்தைப் பயன்படுத்து'],
  accuracy: ['Reported GPS accuracy', 'GPS නිරවද්‍යතා ඇස්තමේන්තුව', 'GPS துல்லியக் கணிப்பு'],
  unknown: ['Unavailable', 'ලබාගත නොහැක', 'கிடைக்கவில்லை'],
  pinSaved: ['Field position confirmed', 'කෙත්බිමේ ස්ථානය තහවුරු කර ඇත', 'வயல் இடம் உறுதிப்படுத்தப்பட்டது'],
  removePin: ['Remove field position', 'කෙත්බිම් ස්ථානය ඉවත් කරන්න', 'வயல் இடத்தை அகற்று'],
  privacy: ['The confirmed position is retained with this assessment and only shared with the visit service when you consent. GPS is not a field boundary.', 'තහවුරු කළ ස්ථානය ඇගයීම සමඟ තබා ගනී. ඔබ එකඟ වූ විට පමණක් සංචාර සේවාවට යවයි. GPS යනු කෙත්බිමේ මායිමක් නොවේ.', 'உறுதிப்படுத்திய இடம் மதிப்பீட்டுடன் வைக்கப்படும். ஒப்புதலுடன் மட்டுமே பார்வைச் சேவைக்கு பகிரப்படும். GPS வயல் எல்லை அல்ல.'],
  manualHelp: ['The starter list contains selected towns only. You can enter any other town or village in your own language.', 'මෙම මූලික ලැයිස්තුවේ තෝරාගත් නගර පමණි. වෙනත් ඕනෑම ගමක් හෝ නගරයක් ඔබේ භාෂාවෙන් ඇතුළත් කරන්න.', 'ஆரம்ப பட்டியலில் சில ஊர்கள் மட்டுமே உள்ளன. வேறு எந்த ஊரையும் உங்கள் மொழியில் உள்ளிடலாம்.'],
} as const;
type Key = keyof typeof COPY;

export default function FieldLocationSelector({ value, onChange }: Props) {
  const { colors } = useAppTheme();
  const { language } = useTranslation();
  const t = (key: Key) => COPY[key][language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(colors), [colors]);
  const [query, setQuery] = useState('');
  const [detected, setDetected] = useState<string[]>([]);
  const [candidate, setCandidate] = useState<FieldPin | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Key | null>(null);
  const active = useRef(true);
  const operation = useRef(0);
  const pending = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; operation.current += 1; pending.current = false; }; }, []);
  const options = useMemo(() => searchTowns(query, detected), [query, detected]);

  function selectTown(town: string) {
    // Changing the town invalidates an already-confirmed pin; confirmation is explicit.
    onChange({ town: town.trim(), pin: value.town === town.trim() ? value.pin : null });
    setQuery('');
  }

  async function locate() {
    if (pending.current) return;
    pending.current = true;
    const id = ++operation.current;
    setLoading(true);
    setMessage(null);
    setDetected([]);
    setCandidate(null);
    try {
      const result = await getFieldLocationSuggestions();
      if (!active.current || id !== operation.current) return;
      if (result.status !== 'ok') { setMessage(result.status); return; }
      setCandidate(result.pin);
      setDetected(result.suggestions);
      setQuery('');
      if (!result.suggestions.length) setMessage('noAddress');
    } finally {
      if (active.current && id === operation.current) {
        pending.current = false;
        setLoading(false);
      }
    }
  }

  const canUseCustom = query.trim().length > 0 && !options.some(o => o.label.toLocaleLowerCase() === query.trim().toLocaleLowerCase());
  const shownPin = candidate ?? value.pin;
  return (
    <View style={s.container}>
      <Text style={s.title}>{t('title')}</Text>
      <Pressable style={s.gps} onPress={locate} disabled={loading} accessibilityRole="button" accessibilityState={{ disabled: loading }}>
        {loading ? <ActivityIndicator color={colors.primary}/> : <Ionicons name="locate-outline" size={27} color={colors.primary}/>}
        <View style={{flex:1}}><Text style={s.gpsTitle}>{t(loading ? 'searching' : 'gps')}</Text><Text style={s.helper}>{t('gpsHelp')}</Text></View>
        {!loading && <Ionicons name="chevron-forward" size={17} color={colors.primary}/>}
      </Pressable>
      {message && <Text style={s.helper}>{t(message)}</Text>}
      {value.town ? <View style={s.selected}><Ionicons name="checkmark-circle" size={23} color={colors.primary}/><View style={{flex:1}}><Text style={s.helper}>{t('selected')}</Text><Text style={s.label}>{value.town}</Text></View><Pressable onPress={() => {onChange({town:'',pin:null});setQuery('');}} accessibilityRole="button"><Text style={s.link}>{t('change')}</Text></Pressable></View> : null}
      <View style={s.search}><Ionicons name="search-outline" size={20} color={colors.textSecondary}/><TextInput style={s.input} value={query} onChangeText={setQuery} placeholder={t('search')} placeholderTextColor={colors.textSecondary} accessibilityLabel={t('search')}/>{query.length > 0 && <Pressable onPress={()=>setQuery('')} accessibilityLabel={t('change')}><Ionicons name="close-circle" size={20} color={colors.textSecondary}/></Pressable>}</View>
      {options.length > 0 && <View style={s.options}><Text style={s.helper}>{t('suggested')}</Text>{options.map(option => <Pressable key={option.label} style={s.option} onPress={()=>selectTown(option.label)} accessibilityRole="button"><Ionicons name="location-outline" size={20} color={colors.primary}/><View style={{flex:1}}><Text style={s.label}>{option.label}</Text><Text style={s.helper}>{t(option.source === 'device' ? 'detected' : 'directory')}</Text></View><Ionicons name={value.town === option.label ? 'checkmark-circle' : 'chevron-forward'} size={18} color={colors.primary}/></Pressable>)}</View>}
      {canUseCustom && <Pressable style={s.option} onPress={()=>selectTown(query)}><Ionicons name="add-circle-outline" size={22} color={colors.primary}/><Text style={[s.label,{flex:1}]}>{t('custom')}: {query.trim()}</Text></Pressable>}
      <Text style={s.helper}>{t('manualHelp')}</Text>
      {shownPin && <View style={s.pinCard}><Text style={s.helper}>{t('accuracy')}: {shownPin.accuracy === null ? t('unknown') : `±${Math.round(shownPin.accuracy)} m`}</Text>{value.pin && !candidate && <Text style={s.label}>{t('pinSaved')}</Text>}{candidate && <Pressable disabled={!value.town} style={s.option} onPress={()=>{onChange({...value,pin:candidate});setCandidate(null);}} accessibilityRole="button" accessibilityState={{disabled:!value.town}}><Ionicons name="location" size={23} color={colors.primary}/><Text style={[s.label,{flex:1,opacity:value.town?1:0.5}]}>{t('confirm')}</Text></Pressable>}{value.pin && <Pressable onPress={()=>{onChange({...value,pin:null});setCandidate(null);}}><Text style={s.link}>{t('removePin')}</Text></Pressable>}<Text style={s.helper}>{t('privacy')}</Text></View>}
    </View>
  );
}
const styles = (C:ThemeColors) => StyleSheet.create({
  container:{gap:10},title:{color:C.text,fontSize:15,fontWeight:'800'},label:{color:C.text,fontSize:14,fontWeight:'600'},helper:{color:C.textSecondary,fontSize:12,lineHeight:18},gps:{flexDirection:'row',alignItems:'center',gap:10,padding:13,borderRadius:14,backgroundColor:C.primaryLight},gpsTitle:{color:C.primary,fontWeight:'800',fontSize:15},selected:{flexDirection:'row',alignItems:'center',gap:9,padding:11,borderRadius:12,borderWidth:1,borderColor:C.border},link:{color:C.primary,fontSize:13,fontWeight:'700'},search:{flexDirection:'row',alignItems:'center',gap:8,minHeight:48,paddingHorizontal:12,borderColor:C.border,borderWidth:1,borderRadius:12,backgroundColor:C.background},input:{flex:1,minHeight:48,color:C.text,fontSize:15},options:{gap:4},option:{minHeight:46,flexDirection:'row',alignItems:'center',gap:9,paddingVertical:8,paddingHorizontal:4,borderBottomWidth:1,borderColor:C.border},pinCard:{padding:12,gap:8,borderRadius:14,backgroundColor:C.primaryLight}
});
