import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Alert, AppState, Image, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {
  AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer,
  useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState,
} from 'expo-audio';
import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import type { DemoRequest } from '@/services/volunteerWorkspaceDemo';

type Copy = readonly [string, string, string];
type Icon = keyof typeof Ionicons.glyphMap;
type Decision = 'accepted' | 'declined' | 'completed';
type Filter = 'new' | 'accepted' | 'completed';
type Phase = 'idle' | 'starting' | 'recording' | 'stopping';
export type LocalMessage = {
  id: string; at: number; kind: 'text' | 'photo' | 'voice';
  text?: string; uri?: string; durationMs?: number;
};
export type ConsultationMessages = Record<string, LocalMessage[]>;

const T = {
  title: ['Farmer consultations', 'ගොවි උපදේශන', 'விவசாய ஆலோசனைகள்'],
  demo: ['Practice inbox · no live connection', 'ආදර්ශ පණිවිඩ · සජීවී සම්බන්ධතාවක් නැත', 'பயிற்சி செய்திகள் · நேரடி இணைப்பு இல்லை'],
  available: ['Available for new requests', 'නව ඉල්ලීම් සඳහා සූදානම්', 'புதிய கோரிக்கைகளுக்குத் தயார்'],
  unavailable: ['Not available for new requests', 'නව ඉල්ලීම් සඳහා සූදානම් නැත', 'புதிய கோரிக்கைகளுக்கு கிடைக்கவில்லை'],
  onlineHelp: ['Enable availability to accept a new request.', 'නව ඉල්ලීමක් භාර ගැනීමට සූදානම් තත්ත්වය සක්‍රිය කරන්න.', 'புதிய கோரிக்கையை ஏற்க கிடைப்பதை இயக்கவும்.'],
  new: ['New', 'නව', 'புதிய'],
  accepted: ['Ongoing', 'දැනට සිදුවන', 'நடைபெறும்'],
  completed: ['Completed', 'අවසන්', 'முடிந்தவை'],
  declined: ['Declined', 'ප්‍රතික්ෂේප කළ', 'நிராகரிக்கப்பட்டது'],
  free: ['Free consultation', 'නොමිලේ උපදේශනය', 'இலவச ஆலோசனை'],
  farmer: ['Sample farmer', 'ආදර්ශ ගොවියා', 'மாதிரி விவசாயி'],
  search: ['Search farmers or topics', 'ගොවීන් හෝ මාතෘකා සොයන්න', 'விவசாயிகள் அல்லது தலைப்புகளைத் தேடுங்கள்'],
  disease: ['Paddy disease', 'වී රෝග', 'நெல் நோய்'],
  nutrition: ['Fertilizer', 'පොහොර', 'உரம்'],
  water: ['Irrigation', 'වාරිමාර්ග', 'நீர்ப்பாசனம்'],
  pests: ['Pest problem', 'පළිබෝධ ගැටලු', 'பூச்சிப் பிரச்சினை'],
  accept: ['Accept', 'භාරගන්න', 'ஏற்கவும்'],
  decline: ['Decline', 'ප්‍රතික්ෂේප කරන්න', 'நிராகரிக்கவும்'],
  open: ['Open chat', 'කතාබස විවෘත කරන්න', 'உரையாடலைத் திறக்கவும்'],
  history: ['View messages', 'පණිවිඩ බලන්න', 'செய்திகளைப் பார்க்கவும்'],
  empty: ['No matching requests', 'ගැළපෙන ඉල්ලීම් නැත', 'பொருந்தும் கோரிக்கைகள் இல்லை'],
  local: ['Practice only. Messages and media are not sent to a real farmer.', 'ආදර්ශය පමණි. පණිවිඩ හා මාධ්‍ය සැබෑ ගොවියෙකුට යවන්නේ නැත.', 'பயிற்சி மட்டும். செய்திகள் மற்றும் ஊடகங்கள் உண்மையான விவசாயிக்கு அனுப்பப்படாது.'],
  initialDisease: ['There are unusual spots on my paddy leaves. Can you help me understand the problem?', 'මගේ වී කොළවල අසාමාන්‍ය පැල්ලම් තිබෙනවා. ගැටලුව තේරුම් ගැනීමට උදව් කරන්න පුළුවන්ද?', 'என் நெல் இலைகளில் வழக்கமற்ற புள்ளிகள் உள்ளன. பிரச்சினையைப் புரிந்துகொள்ள உதவ முடியுமா?'],
  initialNutrition: ['How can I check what fertilizer my crop needs?', 'මගේ වගාවට අවශ්‍ය පොහොර මොනවාද කියලා දැනගන්නේ කොහොමද?', 'என் பயிருக்கு எந்த உரம் தேவை என்பதை எப்படித் தெரிந்துகொள்வது?'],
  initialWater: ['I need advice about water management in my paddy field.', 'මගේ කුඹුරේ ජල කළමනාකරණය ගැන උපදෙස් අවශ්‍යයි.', 'என் நெல் வயலில் நீர் மேலாண்மை பற்றி ஆலோசனை தேவை.'],
  initialPests: ['I have noticed insects around my paddy plants.', 'මගේ වී පැළ වටා කෘමීන් දකින්න ලැබුණා.', 'என் நெல் செடிகளைச் சுற்றி பூச்சிகளைக் கண்டேன்.'],
  write: ['Write a message', 'පණිවිඩයක් ලියන්න', 'செய்தியை எழுதுங்கள்'],
  photo: ['Photo', 'ඡායාරූපය', 'புகைப்படம்'],
  voice: ['Voice message', 'හඬ පණිවිඩය', 'குரல் செய்தி'],
  send: ['Add to practice chat', 'ආදර්ශ කතාබසට එක් කරන්න', 'பயிற்சி உரையாடலில் சேர்க்கவும்'],
  back: ['Back', 'ආපසු', 'பின்னால்'],
  close: ['Close', 'වසන්න', 'மூடவும்'],
  remove: ['Discard', 'ඉවත් කරන්න', 'நீக்கவும்'],
  stop: ['Stop recording', 'පටිගත කිරීම නවත්වන්න', 'பதிவை நிறுத்தவும்'],
  record: ['Record voice', 'හඬ පටිගත කරන්න', 'குரலைப் பதிவு செய்க'],
  play: ['Play voice', 'හඬ වාදනය කරන්න', 'குரலை இயக்கவும்'],
  pause: ['Pause voice', 'හඬ නවත්වන්න', 'குரலை இடைநிறுத்தவும்'],
  error: ['Unable to complete this action', 'මෙම ක්‍රියාව සම්පූර්ණ කළ නොහැක', 'இந்தச் செயலை முடிக்க முடியவில்லை'],
  mic: ['Microphone permission required', 'මයික්‍රෆෝන අවසරය අවශ්‍යයි', 'ஒலிவாங்கி அனுமதி தேவை'],
  short: ['Please record for at least one second.', 'අවම වශයෙන් තත්පරයක් පටිගත කරන්න.', 'குறைந்தது ஒரு வினாடி பதிவு செய்யுங்கள்.'],
  complete: ['Finish consultation', 'උපදේශනය අවසන් කරන්න', 'ஆலோசனையை முடிக்கவும்'],
  closed: ['This practice conversation is closed.', 'මෙම ආදර්ශ කතාබස අවසන් කර ඇත.', 'இந்தப் பயிற்சி உரையாடல் முடிந்தது.'],
  discardDraft: ['Discard unsent draft?', 'නොයැවූ පණිවිඩය ඉවත් කරන්නද?', 'அனுப்பாத வரைவைக் கைவிடவா?'],
  cancel: ['Cancel', 'අවලංගු කරන්න', 'ரத்து செய்க'],
  busy: ['Please stop recording or finish selecting the attachment first.', 'පළමුව පටිගත කිරීම හෝ ඇමුණුම තේරීම අවසන් කරන්න.', 'முதலில் பதிவை நிறுத்தவும் அல்லது இணைப்பைத் தேர்ந்தெடுக்கவும்.'],
  rating: ['Farmer feedback will be available after backend integration.', 'පසුබිම් පද්ධතිය සම්බන්ධ කළ පසු ගොවි ඇගයීම් ලබාගත හැක.', 'பின்தள இணைப்புக்குப் பிறகு விவசாயி மதிப்பீடு கிடைக்கும்.'],
} as const;
const INITIAL = { disease: T.initialDisease, nutrition: T.initialNutrition, water: T.initialWater, pests: T.initialPests };
const MAX_RECORDING_MS = 60000;
const ART = require('../../assets/volunteer/volunteer-service-icons.png');

function Avatar() {
  return <View style={{ width: 48, height: 48, overflow: 'hidden', borderRadius: 24, backgroundColor: '#E3E8D7' }}>
    <Image accessible={false} source={ART} resizeMode="stretch" style={{ position: 'absolute', width: 144, height: 144, left: -48, top: -96 }} />
  </View>;
}
function duration(ms: number) {
  const n = Math.floor(ms / 1000);
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
}
async function deleteVoice(uri: string) {
  if (uri.startsWith('file:')) await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => undefined);
}

type Props = {
  requests: DemoRequest[];
  available: boolean;
  onAvailabilityChange: (value: boolean) => void;
  messages: ConsultationMessages;
  onMessage: (id: string, message: LocalMessage) => void;
  onDecision: (request: DemoRequest, decision: Decision) => void;
  onVoiceCreated: (uri: string) => void;
};

export default function VolunteerConsultationInbox(props: Props) {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const tr = (v: Copy) => v[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C, dark), [C, dark]);
  const [filter, setFilter] = useState<Filter>('new');
  const [search, setSearch] = useState('');
  const [chatId, setChatId] = useState<string | null>(null);
  const chats = props.requests.filter(r => r.kind === 'chat');
  const group = (f: Filter) => chats.filter(r => f === 'completed' ? r.status === 'completed' || r.status === 'declined' : r.status === f);
  const selected = chats.find(r => r.id === chatId && (r.status === 'accepted' || r.status === 'completed'));
  const shown = group(filter).filter(r => [r.id, tr(T.farmer) + ' ' + r.farmer, tr(T[r.topic])].join(' ').toLowerCase().includes(search.trim().toLowerCase()));

  return <View style={{ gap: 13 }}>
    <View style={s.inboxHero}>
      <View style={{ flex: 1, gap: 7 }}>
        <Text style={s.heroTitle}>{tr(T.title)}</Text>
        <Text style={s.heroSub}>{tr(T.free)} · {tr(T.demo)}</Text>
      </View>
      <Ionicons name="chatbubbles-outline" size={42} color="#BCE0AA"/>
    </View>
    <View style={s.availability}>
      <View style={[s.dot, { backgroundColor: props.available ? '#66B976' : C.textSecondary }]}/>
      <Text style={[s.label, { flex: 1 }]}>{tr(props.available ? T.available : T.unavailable)}</Text>
      <Switch accessibilityLabel={tr(T.available)} value={props.available} onValueChange={props.onAvailabilityChange}/>
    </View>
    <View style={s.search}>
      <Ionicons name="search-outline" size={19} color={C.textSecondary}/>
      <TextInput value={search} onChangeText={setSearch} placeholder={tr(T.search)} placeholderTextColor={C.textSecondary} style={[s.input, { minHeight: 44 }]} />
      {!!search && <Pressable accessibilityLabel={tr(T.remove)} onPress={() => setSearch('')}><Ionicons name="close-circle" size={21} color={C.textSecondary}/></Pressable>}
    </View>
    <View style={s.filters}>
      {(['new', 'accepted', 'completed'] as Filter[]).map(f => <Pressable key={f} accessibilityRole="tab" accessibilityState={{ selected: filter === f }} onPress={() => setFilter(f)} style={[s.filter, filter === f && { backgroundColor: C.primaryLight }]}>
        <Text style={[s.filterCount, { color: filter === f ? C.primary : C.text }]}>{group(f).length}</Text>
        <Text style={[s.caption, { textAlign: 'center', fontWeight: filter === f ? '800' : '600' }]}>{tr(T[f])}</Text>
      </Pressable>)}
    </View>
    {!shown.length && <View style={s.empty}><Ionicons name="file-tray-outline" size={40} color={C.textSecondary}/><Text style={s.label}>{tr(T.empty)}</Text></View>}
    {shown.map(r => {
      const history = props.messages[r.id] ?? [];
      const last = history[history.length - 1];
      const preview = last ? (last.kind === 'text' ? last.text : tr(last.kind === 'photo' ? T.photo : T.voice)) : tr(INITIAL[r.topic]);
      return <View key={r.id} style={s.card}>
        <View style={s.row}>
          <Avatar/>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={s.label}>{tr(T.farmer)} {r.farmer}</Text>
            <Text style={s.caption}>{tr(T[r.topic])}</Text>
          </View>
          <Text style={[s.badge, { color: C.primary }]}>{tr(T[r.status])}</Text>
        </View>
        <Text numberOfLines={2} style={s.preview}>{preview}</Text>
        {r.status === 'new' ? <>
          {!props.available && <Text style={s.caption}>{tr(T.onlineHelp)}</Text>}
          <View style={s.row}>
            <Pressable accessibilityRole="button" onPress={() => props.onDecision(r, 'declined')} style={[s.secondary, { flex: 1 }]}><Text style={[s.label, { textAlign: 'center' }]}>{tr(T.decline)}</Text></Pressable>
            <Pressable accessibilityRole="button" disabled={!props.available} accessibilityState={{ disabled: !props.available }} onPress={() => props.onDecision(r, 'accepted')} style={[s.primary, { flex: 1, opacity: props.available ? 1 : 0.45 }]}><Text style={s.primaryText}>{tr(T.accept)}</Text></Pressable>
          </View>
        </> : r.status !== 'declined' && <Pressable accessibilityRole="button" onPress={() => setChatId(r.id)} style={s.primary}><Ionicons name="chatbubble-ellipses-outline" size={18} color={C.onHeader}/><Text style={s.primaryText}>{tr(r.status === 'completed' ? T.history : T.open)}</Text></Pressable>}
      </View>;
    })}
    {selected && <Conversation key={selected.id} request={selected} messages={props.messages[selected.id] ?? []}
      onClose={() => setChatId(null)} onSend={m => props.onMessage(selected.id, m)}
      onFinish={() => props.onDecision(selected, 'completed')} onVoiceCreated={props.onVoiceCreated}/>}
  </View>;
}

function Conversation({ request, messages, onSend, onClose, onFinish, onVoiceCreated }: {
  request: DemoRequest; messages: LocalMessage[]; onSend: (m: LocalMessage) => void;
  onClose: () => void; onFinish: () => void; onVoiceCreated: (uri: string) => void;
}) {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const tr = (v: Copy) => v[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C, dark), [C, dark]);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [voice, setVoice] = useState<{ uri: string; durationMs: number } | null>(null);
  const [fullPhoto, setFullPhoto] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const phaseRef = useRef<Phase>('idle');
  const mounted = useRef(true);
  const cancelStart = useRef(false);
  const pickerLock = useRef(false);
  const started = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder, 200);
  const player = useAudioPlayer(null, { updateInterval: 200 });
  const playback = useAudioPlayerStatus(player);
  const [playing, setPlaying] = useState<string | null>(null);
  const done = request.status !== 'accepted';
  const locked = phase !== 'idle' || picking;
  const voiceDraftRef = useRef<string | null>(null);
  const count = useRef(0);
  const activeUri = useRef<string | null>(null);

  function changePhase(next: Phase) {
    phaseRef.current = next;
    if (mounted.current) setPhase(next);
  }
  function clearTimer() { if (timer.current !== null) clearTimeout(timer.current); timer.current = null; }
  function stopPlayback() { try { player.pause(); } catch {} }

  async function stopRecording(keep: boolean) {
    if (phaseRef.current !== 'recording') return;
    changePhase('stopping');
    clearTimer();
    try {
      const ms = Math.max(recorder.getStatus().durationMillis, Date.now() - started.current);
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) throw new Error('No recording');
      if (keep && mounted.current && ms >= 1000) {
        onVoiceCreated(uri);
        voiceDraftRef.current = uri;
        setVoice({ uri, durationMs: Math.min(ms, MAX_RECORDING_MS) });
      } else {
        await deleteVoice(uri);
        if (keep && mounted.current) Alert.alert(tr(T.short));
      }
    } catch { if (mounted.current) Alert.alert(tr(T.error)); }
    finally {
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      changePhase('idle');
    }
  }

  async function startRecording() {
    if (done || phaseRef.current !== 'idle' || pickerLock.current || voice || photo) return;
    changePhase('starting');
    cancelStart.current = false;
    stopPlayback();
    let prepared = false;
    let recordingStarted = false;
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) { if (mounted.current) Alert.alert(tr(T.mic)); return; }
      if (!mounted.current || cancelStart.current) return;
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, allowsBackgroundRecording: false, shouldPlayInBackground: false });
      await recorder.prepareToRecordAsync();
      prepared = true;
      if (!mounted.current || cancelStart.current) return;
      recorder.record();
      recordingStarted = true;
      started.current = Date.now();
      changePhase('recording');
      timer.current = setTimeout(() => { void stopRecording(true); }, MAX_RECORDING_MS);
    } catch { if (mounted.current) Alert.alert(tr(T.error)); }
    finally {
      if (!recordingStarted) {
        if (prepared) {
          await recorder.stop().catch(() => undefined);
          if (recorder.uri) await deleteVoice(recorder.uri);
        }
        await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
        changePhase('idle');
      }
    }
  }

  // The ref is synchronous, so an asynchronous permission request cannot restart
  // recording after backgrounding, closing, or another recording operation.
  useEffect(() => {
    mounted.current = true;
    const subscription = AppState.addEventListener('change', next => {
      if (next === 'background' || next === 'inactive') {
        if (next === 'background') cancelStart.current = true;
        stopPlayback();
        if (phaseRef.current === 'recording') void stopRecording(false);
      }
    });
    return () => {
      mounted.current = false;
      cancelStart.current = true;
      clearTimer();
      subscription.remove();
      stopPlayback();
      if (phaseRef.current === 'recording') void stopRecording(false);
      if (voiceDraftRef.current) void deleteVoice(voiceDraftRef.current);
    };
    // Recorder and player are the stable Expo hook instances for this conversation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function pickPhoto() {
    if (done || phaseRef.current !== 'idle' || pickerLock.current || photo || voice) return;
    pickerLock.current = true;
    setPicking(true);
    stopPlayback();
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (!result.canceled && mounted.current && result.assets[0]?.uri) setPhoto(result.assets[0].uri);
    } catch { if (mounted.current) Alert.alert(tr(T.error)); }
    finally { pickerLock.current = false; if (mounted.current) setPicking(false); }
  }

  async function play(uri: string) {
    if (phaseRef.current !== 'idle' || pickerLock.current) return;
    try {
      if (activeUri.current === uri) {
        if (playback.playing) { player.pause(); return; }
        if (playback.didJustFinish || (playback.duration > 0 && playback.currentTime >= playback.duration - 0.1)) await player.seekTo(0);
      } else {
        player.pause(); player.replace(uri); activeUri.current = uri; setPlaying(uri);
      }
      player.play();
    } catch { Alert.alert(tr(T.error)); }
  }

  function discardVoice() {
    if (!voice) return;
    stopPlayback();
    activeUri.current = null;
    setPlaying(null);
    voiceDraftRef.current = null;
    void deleteVoice(voice.uri);
    setVoice(null);
  }

  function send() {
    if (done || phaseRef.current !== 'idle' || pickerLock.current) return;
    const now = Date.now();
    const id = () => request.id + '-' + now + '-' + count.current++ + '-' + Math.random().toString(36).slice(2, 8);
    if (photo) { onSend({ id: id(), at: now, kind: 'photo', uri: photo }); setPhoto(null); }
    if (voice) {
      onSend({ id: id(), at: now, kind: 'voice', uri: voice.uri, durationMs: voice.durationMs });
      voiceDraftRef.current = null; setVoice(null);
    }
    if (text.trim()) { onSend({ id: id(), at: now, kind: 'text', text: text.trim() }); setText(''); }
  }

  function close() {
    if (fullPhoto) { setFullPhoto(null); return; }
    if (phaseRef.current !== 'idle' || pickerLock.current) { Alert.alert(tr(T.busy)); return; }
    if (text.trim() || photo || voice) {
      Alert.alert(tr(T.discardDraft), undefined, [
        { text: tr(T.cancel), style: 'cancel' },
        { text: tr(T.remove), style: 'destructive', onPress: onClose },
      ]);
      return;
    }
    onClose();
  }
  function iconButton(icon: Icon, label: Copy, onPress: () => void, disabled = false) {
    return <Pressable accessibilityRole="button" accessibilityLabel={tr(label)} disabled={disabled} accessibilityState={{ disabled }} onPress={onPress} style={[s.iconButton, disabled && { opacity: 0.35 }]}>
      <Ionicons name={icon} size={23} color={C.primary}/>
    </Pressable>;
  }
  function audio(uri: string, ms: number) {
    const active = playing === uri && playback.playing;
    return <Pressable accessibilityRole="button" accessibilityLabel={tr(active ? T.pause : T.play)} disabled={locked} onPress={() => void play(uri)} style={s.audio}>
      <Ionicons name={active ? 'pause-circle' : 'play-circle'} size={36} color={C.primary}/>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={s.wave}>{[9, 17, 11, 23, 30, 13, 25, 18, 27, 12, 20, 9].map((h, i) => <View key={i} style={{ height: h, flex: 1, maxWidth: 4, borderRadius: 3, backgroundColor: C.primary, opacity: 0.55 }}/>)}</View>
        <Text style={s.caption}>{duration(playing === uri && playback.playing ? playback.currentTime * 1000 : ms)}</Text>
      </View>
    </Pressable>;
  }

  return <Modal visible animationType="fade" presentationStyle="fullScreen" onRequestClose={close}>
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.chatHeader}>
          {iconButton('arrow-back', T.back, close)}
          <Avatar/>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.label}>{tr(T.farmer)} {request.farmer}</Text>
            <Text style={s.caption}>{tr(T[rqStatus(request)])} · {tr(T.free)}</Text>
          </View>
        </View>
        <View style={s.demoBanner}><Ionicons name="information-circle-outline" size={17} color={C.textSecondary}/><Text style={[s.caption, { flex: 1 }]}>{tr(T.local)}</Text></View>
        {!done && <Pressable accessibilityRole="button" disabled={locked || !!photo || !!voice || !!text.trim()} accessibilityState={{ disabled: locked || !!photo || !!voice || !!text.trim() }} onPress={onFinish}
          style={[s.finishBar, (locked || !!photo || !!voice || !!text.trim()) && { opacity: 0.45 }]}>
          <Ionicons name="checkmark-done-outline" color={C.primary} size={19}/><Text style={[s.label, { color: C.primary, fontSize: 13, flexShrink: 1 }]}>{tr(T.complete)}</Text>
        </Pressable>}
        <ScrollView
          ref={(node) => {
            scroll.current = node;
          }}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.chatContent}
          onContentSizeChange={() => {
            scroll.current?.scrollToEnd({ animated: false });
          }}
        >
          <Text style={s.topicPill}>{tr(T[request.topic])}</Text>
          <View style={s.incoming}><Text style={s.messageText}>{tr(INITIAL[request.topic])}</Text><Text style={s.time}>{tr(T.farmer)} {request.farmer}</Text></View>
          {messages.map(m => <View key={m.id} style={s.outgoing}>
            {m.kind === 'text' && <Text style={s.messageText}>{m.text}</Text>}
            {m.kind === 'photo' && m.uri && <Pressable accessibilityRole="button" accessibilityLabel={tr(T.photo)} onPress={() => setFullPhoto(m.uri ?? null)}><Image source={{ uri: m.uri }} resizeMode="cover" style={s.messagePhoto}/></Pressable>}
            {m.kind === 'voice' && m.uri && audio(m.uri, m.durationMs ?? 0)}
            <View style={s.timeRow}><Text style={s.time}>{new Date(m.at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</Text><Ionicons name="save-outline" size={12} color={C.textSecondary}/></View>
          </View>)}
          {done && <Text style={s.topicPill}>{tr(T.closed)}</Text>}
        </ScrollView>
        {done ? <View style={s.composer}><Text style={s.caption}>{tr(T.rating)}</Text></View> :
          <View style={s.composer}>
            {photo && <View style={s.draft}><Image source={{ uri: photo }} style={{ width: 64, height: 64, borderRadius: 10 }}/><Text style={[s.label, { flex: 1 }]}>{tr(T.photo)}</Text>{iconButton('trash-outline', T.remove, () => setPhoto(null))}</View>}
            {voice && <View style={s.draft}><View style={{ flex: 1 }}>{audio(voice.uri, voice.durationMs)}</View>{iconButton('trash-outline', T.remove, discardVoice)}</View>}
            {phase !== 'idle' && <View style={s.draft}><Ionicons name="mic" size={22} color={C.error}/><Text style={[s.label, { flex: 1 }]}>{duration(recorderState.durationMillis ?? 0)} / 1:00</Text>{iconButton('stop-circle-outline', T.stop, () => void stopRecording(true), phase !== 'recording')}</View>}
            <View style={s.composeRow}>
              {iconButton('image-outline', T.photo, () => void pickPhoto(), locked || !!voice || !!photo)}
              <TextInput editable={!locked} multiline maxLength={2000} value={text} onChangeText={setText} placeholder={tr(T.write)} placeholderTextColor={C.textSecondary} style={s.composeInput}/>
              {iconButton('mic-outline', T.record, () => void startRecording(), locked || !!voice || !!photo)}
              <Pressable accessibilityRole="button" accessibilityLabel={tr(T.send)} disabled={locked || (!text.trim() && !photo && !voice)} onPress={send} style={[s.send, (locked || (!text.trim() && !photo && !voice)) && { opacity: 0.4 }]}><Ionicons name="send" color={C.onHeader} size={21}/></Pressable>
            </View>
          </View>}
        {fullPhoto && <View style={[StyleSheet.absoluteFill, { backgroundColor: '#101713', padding: 12, zIndex: 10 }]}><Pressable accessibilityRole="button" accessibilityLabel={tr(T.close)} onPress={() => setFullPhoto(null)} style={{ alignSelf: 'flex-end', padding: 12 }}><Ionicons name="close-circle" color="#FFFFFF" size={32}/></Pressable><Image source={{ uri: fullPhoto }} resizeMode="contain" style={{ flex: 1, width: '100%' }}/></View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}

function rqStatus(request: DemoRequest): 'accepted' | 'completed' {
  return request.status === 'completed' ? 'completed' : 'accepted';
}
const styles = (C: ReturnType<typeof useAppTheme>['colors'], dark: boolean) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  inboxHero: { borderRadius: 22, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#174A33' },
  heroTitle: { color: '#FFFFFF', fontSize: 23, lineHeight: 31, fontWeight: '800' },
  heroSub: { color: '#D9E9D6', fontSize: 12, lineHeight: 18 },
  availability: { flexDirection: 'row', gap: 10, alignItems: 'center', borderRadius: 16, padding: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  dot: { width: 10, height: 10, borderRadius: 5 },
  label: { color: C.text, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 18 },
  preview: { color: C.textSecondary, fontSize: 14, lineHeight: 21 },
  search: { backgroundColor: C.surface, paddingHorizontal: 13, borderRadius: 14, borderWidth: 1, borderColor: C.border, flexDirection: 'row', alignItems: 'center', gap: 9 },
  input: { flex: 1, color: C.text, fontSize: 14 },
  filters: { flexDirection: 'row', padding: 4, gap: 4, backgroundColor: C.surface, borderRadius: 18, borderWidth: 1, borderColor: C.border },
  filter: { flex: 1, alignItems: 'center', padding: 9, borderRadius: 13, gap: 3 },
  filterCount: { fontWeight: '900', fontSize: 22 },
  empty: { alignItems: 'center', padding: 28, gap: 12 },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 14, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { fontSize: 11, fontWeight: '800', backgroundColor: C.primaryLight, padding: 7, borderRadius: 9, maxWidth: '35%' },
  primary: { minHeight: 46, backgroundColor: C.header, borderRadius: 13, padding: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  primaryText: { color: C.onHeader, fontSize: 14, fontWeight: '800', textAlign: 'center', flexShrink: 1 },
  secondary: { minHeight: 46, borderRadius: 13, borderWidth: 1, borderColor: C.border, justifyContent: 'center', padding: 8 },
  chatHeader: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border, paddingHorizontal: 10, paddingVertical: 12 },
  iconButton: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  demoBanner: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: C.surface, paddingHorizontal: 15, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.border },
  finishBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 9, minHeight: 44, gap: 8, backgroundColor: C.primaryLight },
  chatContent: { padding: 15, gap: 12, flexGrow: 1 },
  topicPill: { alignSelf: 'center', textAlign: 'center', fontSize: 12, lineHeight: 18, color: C.textSecondary, padding: 8, borderRadius: 10, backgroundColor: C.surface },
  incoming: { alignSelf: 'flex-start', maxWidth: '88%', backgroundColor: C.surface, borderRadius: 17, borderTopLeftRadius: 5, borderWidth: 1, borderColor: C.border, padding: 12, gap: 5 },
  outgoing: { alignSelf: 'flex-end', maxWidth: '88%', backgroundColor: dark ? '#294A38' : '#E0EEDB', borderRadius: 17, borderTopRightRadius: 5, padding: 11, gap: 5 },
  messageText: { color: C.text, fontSize: 15, lineHeight: 22 },
  time: { fontSize: 10, color: C.textSecondary, alignSelf: 'flex-end' },
  timeRow: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 4 },
  messagePhoto: { width: 210, maxWidth: '100%', height: 165, borderRadius: 11 },
  audio: { flexDirection: 'row', width: 180, maxWidth: '100%', alignItems: 'center', gap: 8 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 32 },
  composer: { backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.border, padding: 10, gap: 8 },
  composeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  composeInput: { flex: 1, minHeight: 44, maxHeight: 115, borderRadius: 21, backgroundColor: C.background, borderWidth: 1, borderColor: C.border, paddingHorizontal: 13, paddingVertical: 11, fontSize: 15, color: C.text },
  send: { width: 45, height: 45, borderRadius: 23, backgroundColor: C.header, alignItems: 'center', justifyContent: 'center' },
  draft: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.background, borderRadius: 13, padding: 9 },
});