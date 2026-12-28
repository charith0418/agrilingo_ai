import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  AppState,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';

import {
  RecordingPresets,
  AudioModule,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio';

import Ionicons from '@expo/vector-icons/Ionicons';

import { useAppTheme } from '@/context/ThemeContext';
import { useSession } from '@/context/SessionContext';
import { useRouter } from 'expo-router';

import {
  CONSULTATION_DEMO,
  SPECIALTIES,
  type Specialty,
  useConsultationCopy,
} from './consultationCopy';

import { ConsultationLoadingVisual } from './ConsultationEntryLoader';

// ==========================================
// CONSULTATION CATEGORY APPEARANCE
// ==========================================

const CATEGORY_APPEARANCE: Record<
  Specialty,
  {
    icon:
      React.ComponentProps<
        typeof Ionicons
      >['name'];

    lightBackground: string;

    darkBackground: string;

    lightColor: string;

    darkColor: string;
  }
> = {

  // Paddy diseases

  disease: {
    icon: 'medkit-outline',

    lightBackground: '#F3E8D1',

    darkBackground: '#493D29',

    lightColor: '#94631D',

    darkColor: '#E6C178',
  },

  // Soil and fertilizer

  nutrition: {
    icon: 'flask-outline',

    lightBackground: '#E6ECD7',

    darkBackground: '#35452B',

    lightColor: '#55752D',

    darkColor: '#BED996',
  },

  // Pest control

  pests: {
    icon: 'bug-outline',

    lightBackground: '#ECE2F7',

    darkBackground: '#43354E',

    lightColor: '#8051AA',

    darkColor: '#C6A5EB',
  },

  // Water management

  water: {
    icon: 'water-outline',

    lightBackground: '#E0EFFB',

    darkBackground: '#263F54',

    lightColor: '#2874B7',

    darkColor: '#96CEFF',
  },

  // Crop growth

  growth: {
    icon: 'trending-up-outline',

    lightBackground: '#DCEFE5',

    darkBackground: '#29483B',

    lightColor: '#26805A',

    darkColor: '#9DE0BB',
  },

  // General farming assistance

  general: {
    icon: 'chatbubbles-outline',

    lightBackground: '#E7E8F1',

    darkBackground: '#363F52',

    lightColor: '#586C91',

    darkColor: '#B8CAE9',
  },

};

// ==========================================
// TYPES
// ==========================================

type VoiceClip = {
  uri: string;
  durationMs: number;
};

type VoicePhase =
  | 'idle'
  | 'starting'
  | 'recording'
  | 'stopping';

type Message = {
  id: number;
  sender: 'farmer' | 'expert';
  text: string;
  photos: string[];
  createdAt: number;
  assessment?: boolean;
  voice?: VoiceClip;
};

type Props = {
  assessmentPhotoCount: number;
  onFieldVisit: () => void;
};

type Phase =
  | 'choose'
  | 'waiting'
  | 'chat'
  | 'rate'
  | 'done';

const MAX_PHOTOS = 6;
const MAX_VOICE_MS = 120_000;

// ==========================================
// UTILITIES
// ==========================================

function formatDuration(ms: number) {
  const seconds = Math.max(
    0,
    Math.floor(ms / 1000),
  );

  return (
    Math.floor(seconds / 60) +
    ':' +
    String(seconds % 60).padStart(2, '0')
  );
}

async function removeLocalVoice(uri: string) {
  try {
    if (Platform.OS === 'web') {
      if (uri.startsWith('blob:')) {
        URL.revokeObjectURL(uri);
      }
    } else if (uri.startsWith('file:')) {
      await FileSystem.deleteAsync(uri, {
        idempotent: true,
      });
    }
  } catch {
    // Temporary file may already be removed.
  }
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function RemoteGuidance({
  assessmentPhotoCount,
  onFieldVisit,
}: Props) {
  const { dark, colors: C } = useAppTheme();
  const { status } = useSession();

  const router = useRouter();
  const tr = useConsultationCopy();

  // ========================================
  // CONSULTATION STATE
  // ========================================

  const [phase, setPhase] =
    useState<Phase>('choose');

  const [category, setCategory] =
    useState<Specialty | null>(null);

  const [draft, setDraft] =
    useState('');

  const [photos, setPhotos] =
    useState<string[]>([]);

  const [messages, setMessages] =
    useState<Message[]>([]);

  const [preview, setPreview] =
    useState<string | null>(null);

  const [rating, setRating] =
    useState(0);

  const [feedback, setFeedback] =
    useState('');

  const [attachAssessment, setAttachAssessment] =
    useState(false);

  const [chatVisible, setChatVisible] =
    useState(false);

  const [attachmentMenu, setAttachmentMenu] =
    useState(false);

  const [chatMenu, setChatMenu] =
    useState(false);

  const [picking, setPicking] =
    useState(false);

  const [typing, setTyping] =
    useState(false);

  const nextId = useRef(1);
  const pickerLock = useRef(false);

  const scroll =
    useRef<React.ComponentRef<typeof ScrollView>>(
      null,
    );

  // ========================================
  // AUDIO RECORDING STATE
  // ========================================

  const recorder = useAudioRecorder(
    RecordingPresets.HIGH_QUALITY,
  );

  const recorderState =
    useAudioRecorderState(recorder, 200);

  const player = useAudioPlayer(null, {
    updateInterval: 200,
  });

  const playback =
    useAudioPlayerStatus(player);

  const [voicePhase, setVoicePhase] =
    useState<VoicePhase>('idle');

  const voicePhaseRef =
    useRef<VoicePhase>('idle');

  const startedAt = useRef(0);

  const priorRecordingUri =
    useRef<string | null>(null);

  const capTimer =
    useRef<ReturnType<typeof setTimeout> | null>(
      null,
    );

  const [voiceDraft, setVoiceDraft] =
    useState<VoiceClip | null>(null);

  const [playingVoice, setPlayingVoice] =
    useState<string | null>(null);

  const playingVoiceRef =
    useRef<string | null>(null);

  const voiceFiles =
    useRef(new Set<string>());

  const mounted = useRef(true);

  const startCancelled =
    useRef(false);

  // ========================================
  // RECORDING PHASE
  // ========================================

  function setRecordingPhase(next: VoicePhase) {
    voicePhaseRef.current = next;

    if (mounted.current) {
      setVoicePhase(next);
    }
  }

  // ========================================
  // START VOICE RECORDING
  // CORRECTED
  // ========================================

  async function startVoice() {
    if (
      !CONSULTATION_DEMO ||
      !chatVisible ||
      pickerLock.current ||
      voicePhaseRef.current !== 'idle' ||
      voiceDraft
    ) {
      return;
    }

    let recordingStarted = false;

    setRecordingPhase('starting');

    startCancelled.current = false;

    priorRecordingUri.current =
      recorder.uri ?? null;

    Keyboard.dismiss();

    setChatMenu(false);
    setAttachmentMenu(false);

    try {
      player.pause();

      playingVoiceRef.current = null;
      setPlayingVoice(null);

      const permission =
        await AudioModule.requestRecordingPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          tr([
            'Microphone permission required',
            'මයික්‍රෆෝන අවසරය අවශ්‍යයි',
            'ஒலிவாங்கி அனுமதி தேவை',
          ]),
        );

        return;
      }

      if (
        startCancelled.current ||
        !mounted.current
      ) {
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
        allowsBackgroundRecording: false,
        shouldPlayInBackground: false,
      });

      await recorder.prepareToRecordAsync();

      if (
        startCancelled.current ||
        !mounted.current ||
        (
          Platform.OS !== 'web' &&
          AppState.currentState === 'background'
        )
      ) {
        try {
          await recorder.stop();
        } catch {}

        if (
          recorder.uri &&
          recorder.uri !== priorRecordingUri.current
        ) {
          await removeLocalVoice(recorder.uri);
        }

        return;
      }

      recorder.record();

      recordingStarted = true;

      startedAt.current = Date.now();

      setRecordingPhase('recording');

      capTimer.current = setTimeout(
        () => void stopVoice(true),
        MAX_VOICE_MS,
      );
    } catch {
      try {
        await recorder.stop();
      } catch {}

      if (
        recorder.uri &&
        recorder.uri !== priorRecordingUri.current
      ) {
        await removeLocalVoice(recorder.uri);
      }

      Alert.alert(
        tr([
          'Recording could not start',
          'හඬ පටිගත කළ නොහැක',
          'குரல் பதிவைத் தொடங்க முடியவில்லை',
        ]),
      );
    } finally {
      if (!recordingStarted) {
        await setAudioModeAsync({
          allowsRecording: false,
        }).catch(() => undefined);

        setRecordingPhase('idle');
      }
    }
  }

  // ========================================
  // STOP VOICE RECORDING
  // ========================================

  async function stopVoice(keep: boolean) {
    if (
      voicePhaseRef.current !== 'recording'
    ) {
      return;
    }

    setRecordingPhase('stopping');

    if (capTimer.current !== null) {
      clearTimeout(capTimer.current);
    }

    capTimer.current = null;

    try {
      const measured =
        recorder.getStatus().durationMillis;

      const durationMs = Math.max(
        0,
        measured > 0
          ? measured
          : Date.now() - startedAt.current,
      );

      await recorder.stop();

      const uri = recorder.uri;

      if (
        !uri ||
        uri === priorRecordingUri.current
      ) {
        throw new Error(
          'New recording URI missing',
        );
      }

      if (
        keep &&
        mounted.current &&
        durationMs >= 300
      ) {
        voiceFiles.current.add(uri);

        setVoiceDraft({
          uri,
          durationMs,
        });
      } else {
        await removeLocalVoice(uri);

        if (keep && mounted.current) {
          Alert.alert(
            tr([
              'Record a little longer',
              'තව ටිකක් පටිගත කරන්න',
              'இன்னும் சிறிது நேரம் பதிவு செய்யுங்கள்',
            ]),
          );
        }
      }
    } catch {
      if (
        recorder.uri &&
        recorder.uri !== priorRecordingUri.current
      ) {
        await removeLocalVoice(recorder.uri);
      }

      if (keep && mounted.current) {
        Alert.alert(
          tr([
            'Could not save voice message',
            'හඬ පණිවිඩය සුරැකිය නොහැක',
            'குரல் செய்தியைச் சேமிக்க முடியவில்லை',
          ]),
        );
      }
    } finally {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      }).catch(() => undefined);

      setRecordingPhase('idle');
    }
  }

  // ========================================
  // AUDIO CLEANUP
  // ========================================

  useEffect(() => {
    mounted.current = true;

    const files = voiceFiles.current;

    const subscription =
      AppState.addEventListener(
        'change',
        state => {
          if (state === 'background') {
            if (
              voicePhaseRef.current ===
              'recording'
            ) {
              void stopVoice(false);
            }

            player.pause();
          }
        },
      );

    return () => {
      mounted.current = false;
      startCancelled.current = true;

      if (capTimer.current !== null) {
        clearTimeout(capTimer.current);
      }

      capTimer.current = null;

      subscription.remove();

      for (const uri of files) {
        void removeLocalVoice(uri);
      }

      files.clear();

      if (
        voicePhaseRef.current !== 'idle'
      ) {
        void setAudioModeAsync({
          allowsRecording: false,
        }).catch(() => undefined);
      }
    };
  }, [recorder, player]);

  useEffect(() => {
    if (
      voicePhase === 'recording' &&
      recorderState.durationMillis >= MAX_VOICE_MS
    ) {
      void stopVoice(true);
    }
  }, [
    voicePhase,
    recorderState.durationMillis,
  ]);

  // ========================================
  // PLAY VOICE MESSAGE
  // ========================================

  async function toggleVoice(uri: string) {
    if (
      voicePhaseRef.current !== 'idle' ||
      pickerLock.current
    ) {
      return;
    }

    try {
      if (playingVoiceRef.current === uri) {
        if (playback.playing) {
          player.pause();
          return;
        }

        if (
          playback.didJustFinish ||
          (
            playback.duration > 0 &&
            playback.currentTime >=
              playback.duration - 0.1
          )
        ) {
          await player.seekTo(0);
        }
      } else {
        player.pause();

        player.replace(uri);

        playingVoiceRef.current = uri;

        setPlayingVoice(uri);
      }

      player.play();
    } catch {
      Alert.alert(
        tr([
          'Could not play voice message',
          'හඬ පණිවිඩය වාදනය කළ නොහැක',
          'குரல் செய்தியை இயக்க முடியவில்லை',
        ]),
      );
    }
  }

  // ========================================
  // DELETE VOICE DRAFT
  // ========================================

  function discardVoiceDraft() {
    if (!voiceDraft) return;

    if (
      playingVoiceRef.current === voiceDraft.uri
    ) {
      player.pause();

      playingVoiceRef.current = null;

      setPlayingVoice(null);
    }

    void removeLocalVoice(voiceDraft.uri);

    voiceFiles.current.delete(
      voiceDraft.uri,
    );

    setVoiceDraft(null);
  }

  function clearVoiceFiles() {
    player.pause();

    playingVoiceRef.current = null;

    setPlayingVoice(null);

    for (const uri of voiceFiles.current) {
      void removeLocalVoice(uri);
    }

    voiceFiles.current.clear();

    setVoiceDraft(null);
  }

  const hasContent = !!(
    draft.trim() ||
    photos.length ||
    attachAssessment ||
    voiceDraft
  );

  // ========================================
  // VOICE MESSAGE BUBBLE
  // ========================================

  function voiceBubble(clip: VoiceClip) {
    const active =
      playingVoice === clip.uri;

    const playing =
      active && playback.playing;

    const total =
      active && playback.duration > 0
        ? playback.duration * 1000
        : clip.durationMs;

    const position = active
      ? Math.min(
          total,
          Math.max(
            0,
            playback.currentTime * 1000,
          ),
        )
      : 0;

    const progress =
      total > 0
        ? Math.round(
            (position / total) * 100,
          )
        : 0;

    return (
      <View style={chat.voiceBubble}>
        <Pressable
          accessibilityRole="button"

          accessibilityLabel={
            playing
              ? tr([
                  'Pause voice message',
                  'හඬ පණිවිඩය නවත්වන්න',
                  'குரல் செய்தியை நிறுத்து',
                ])
              : tr([
                  'Play voice message',
                  'හඬ පණිවිඩය වාදනය කරන්න',
                  'குரல் செய்தியை இயக்கு',
                ])
          }

          disabled={
            voicePhase !== 'idle'
          }

          onPress={() =>
            void toggleVoice(clip.uri)
          }

          style={[
            chat.voicePlay,
            {
              backgroundColor:
                C.primaryLight,
            },
          ]}
        >
          <Ionicons
            name={
              playing ? 'pause' : 'play'
            }
            size={22}
            color={C.primary}
          />
        </Pressable>

        <View
          style={{
            flex: 1,
            gap: 6,
            minWidth: 0,
          }}
        >
          <View
            style={[
              chat.voiceTrack,
              {
                backgroundColor: C.border,
              },
            ]}
          >
            <View
              style={{
                width: `${progress}%`,
                height: '100%',
                backgroundColor: C.primary,
                borderRadius: 4,
              }}
            />
          </View>

          <Text
            style={{
              color: C.textSecondary,
              fontSize: 11,
            }}
          >
            {formatDuration(position)}
            {' / '}
            {formatDuration(total)}
          </Text>
        </View>

        <Ionicons
          name="mic-outline"
          size={20}
          color={C.primary}
        />
      </View>
    );
  }

  // ========================================
  // DEMO EXPERT MESSAGES
  // ========================================

  const welcome = tr([
    'Hello! Please tell me what is happening in your paddy field. You can send photos or a voice message.',
    'ආයුබෝවන්! ඔබේ කුඹුරේ ගැටලුව ගැන කියන්න. ඡායාරූප හෝ හඬ පණිවිඩයක් යැවිය හැක.',
    'வணக்கம்! உங்கள் நெல் வயலில் உள்ள பிரச்சினையைச் சொல்லுங்கள். படங்கள் அல்லது குரல் செய்தி அனுப்பலாம்.',
  ]);

  const demoReply = tr([
    'Thank you for the details. This is a demo reply. In the live service, your volunteer will review your messages, photos and voice notes.',
    'විස්තර සඳහා ස්තූතියි. මෙය ආදර්ශ පිළිතුරකි. සජීවී සේවාවේදී උපදේශකයා ඔබේ පණිවිඩය සහ ඡායාරූප පරීක්ෂා කරයි.',
    'விவரங்களுக்கு நன்றி. இது மாதிரி பதில். நேரடி சேவையில் நிபுணர் உங்கள் செய்தியையும் படங்களையும் பார்ப்பார்.',
  ]);

  function scrollToLatest(
    animated = true,
  ) {
    scroll.current?.scrollToEnd({
      animated,
    });
  }

  function timeLabel(value: number) {
    return new Date(value).toLocaleTimeString(
      undefined,
      {
        hour: '2-digit',
        minute: '2-digit',
      },
    );
  }

  // ========================================
  // DEMO EXPERT MATCHING
  // ========================================

  useEffect(() => {
    if (
      phase !== 'waiting' ||
      !CONSULTATION_DEMO
    ) {
      return;
    }

    const timer = setTimeout(() => {
      setMessages([
        {
          id: nextId.current++,
          sender: 'expert',
          text: welcome,
          photos: [],
          createdAt: Date.now(),
        },
      ]);

      setChatVisible(true);
      setPhase('chat');
    }, 1800);

    return () => clearTimeout(timer);
  }, [phase, welcome]);

  const lastMessage =
    messages[messages.length - 1];

  useEffect(() => {
    if (
      !CONSULTATION_DEMO ||
      phase !== 'chat' ||
      lastMessage?.sender !== 'farmer'
    ) {
      setTyping(false);
      return;
    }

    setTyping(true);

    const timer = setTimeout(() => {
      const reply: Message = {
        id: nextId.current++,
        sender: 'expert',
        text: demoReply,
        photos: [],
        createdAt: Date.now(),
      };

      setMessages(current => [
        ...current,
        reply,
      ]);

      setTyping(false);
    }, 1200);

    return () => clearTimeout(timer);
  }, [
    phase,
    lastMessage?.id,
    lastMessage?.sender,
    demoReply,
  ]);

  // ========================================
  // CAMERA AND GALLERY
  // ========================================

  async function pickPhotos(camera: boolean) {
    if (
      pickerLock.current ||
      photos.length >= MAX_PHOTOS
    ) {
      return;
    }

    pickerLock.current = true;

    setPicking(true);

    try {
      if (
        camera &&
        Platform.OS !== 'web'
      ) {
        const permission =
          await ImagePicker.requestCameraPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            tr([
              'Camera permission required',
              'කැමරා අවසරය අවශ්‍යයි',
              'கேமரா அனுமதி தேவை',
            ]),
          );

          return;
        }
      }

      const result = camera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.8,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            selectionLimit:
              MAX_PHOTOS - photos.length,
            quality: 0.8,
          });

      if (!result.canceled) {
        setPhotos(current =>
          [
            ...new Set([
              ...current,
              ...result.assets.map(
                asset => asset.uri,
              ),
            ]),
          ].slice(0, MAX_PHOTOS),
        );

        setAttachmentMenu(false);
      }
    } catch {
      Alert.alert(
        tr([
          'Could not open photos',
          'ඡායාරූප විවෘත කළ නොහැක',
          'படங்களைத் திறக்க முடியவில்லை',
        ]),
      );
    } finally {
      setPicking(false);
      pickerLock.current = false;
    }
  }

  // ========================================
  // CHAT ACTIONS
  // ========================================

  function closeChat() {
    if (
      pickerLock.current ||
      voicePhaseRef.current === 'starting' ||
      voicePhaseRef.current === 'stopping'
    ) {
      return;
    }

    if (
      voicePhaseRef.current === 'recording'
    ) {
      void stopVoice(false);
      return;
    }

    player.pause();

    if (preview) {
      setPreview(null);
      return;
    }

    if (
      chatMenu ||
      attachmentMenu
    ) {
      setChatMenu(false);
      setAttachmentMenu(false);
      return;
    }

    Keyboard.dismiss();

    setChatVisible(false);
  }

  function finishChat() {
    player.pause();

    discardVoiceDraft();

    Keyboard.dismiss();

    setChatMenu(false);
    setAttachmentMenu(false);
    setChatVisible(false);

    setPhase('rate');
  }

  function send() {
    if (
      phase !== 'chat' ||
      !CONSULTATION_DEMO ||
      !hasContent ||
      voicePhaseRef.current !== 'idle' ||
      pickerLock.current
    ) {
      return;
    }

    const message: Message = {
      id: nextId.current++,
      sender: 'farmer',
      text: draft.trim(),
      photos: [...photos],
      createdAt: Date.now(),
      assessment: attachAssessment,
      voice: voiceDraft ?? undefined,
    };

    setMessages(current => [
      ...current,
      message,
    ]);

    setDraft('');
    setVoiceDraft(null);
    setPhotos([]);
    setAttachAssessment(false);
    setAttachmentMenu(false);
  }

  // ========================================
  // REUSABLE BUTTON
  // ========================================

  const primary = (
    label: string,
    onPress: () => void,
    disabled = false,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}

      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 48,
        padding: 13,
        borderRadius: 14,
        backgroundColor: C.header,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Text
        style={{
          color: C.onHeader,
          textAlign: 'center',
          fontWeight: '800',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );

  const card = {
    backgroundColor: C.surface,
    borderRadius: 18,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: C.border,
  } as const;

  const title = {
    color: C.text,
    fontSize: 22,
    fontWeight: '800',
  } as const;

  const body = {
    color: C.textSecondary,
    lineHeight: 20,
  } as const;

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (
    <View style={{ gap: 14 }}>

      {/* SERVICE HEADER */}

      <View
        style={{
          ...card,
          backgroundColor: C.primaryLight,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <Ionicons
          name="chatbubbles-outline"
          size={30}
          color={C.primary}
        />

        <View style={{ flex: 1, gap: 4 }}>
          <Text
            style={{
              color: C.primary,
              fontWeight: '800',
              fontSize: 18,
            }}
          >
            {tr([
              'Talk to an Expert',
              'විශේෂඥ උපදෙස් ලබාගන්න',
              'நிபுணரிடம் ஆலோசனை பெறுங்கள்',
            ])}
          </Text>

          <Text
            style={{
              color: C.primary,
              fontWeight: '700',
            }}
          >
            {tr([
              'FREE',
              'නොමිලේ',
              'இலவசம்',
            ])}
          </Text>
        </View>
      </View>

      {/* DEMO INFORMATION */}

      <View
        style={{
          ...card,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <Ionicons
          name="information-circle-outline"
          size={23}
          color={C.warning}
        />

        <Text style={{ ...body, flex: 1 }}>
          {CONSULTATION_DEMO
            ? tr([
                'Demo chat — no real volunteer is connected. Photos and messages stay on this screen.',
                'ආදර්ශ කතාබහ — සැබෑ උපදේශකයෙකු සම්බන්ධ නැත. ඡායාරූප සහ පණිවිඩ මෙම තිරයේ පමණි.',
                'மாதிரி உரையாடல் — உண்மையான நிபுணர் இணைக்கப்படவில்லை. படங்களும் செய்திகளும் இந்தத் திரையில் மட்டுமே உள்ளன.',
              ])
            : tr([
                'Live expert chat is not connected yet.',
                'සජීවී උපදේශන කතාබහ තවම සම්බන්ධ නැත.',
                'நேரடி நிபுணர் உரையாடல் இன்னும் இணைக்கப்படவில்லை.',
              ])}
        </Text>
      </View>

      {/* SELECT PROBLEM CATEGORY */}

      {phase === 'choose' && (
        <>
          <Text style={title}>
            {tr([
              'How can we help?',
              'අප ඔබට කෙසේ සහාය විය යුතුද?',
              'நாங்கள் எவ்வாறு உதவலாம்?',
            ])}
          </Text>

          <Text style={body}>
            {tr([
              'Select your problem. We will connect you with a suitable available volunteer when the service is live.',
              'ඔබේ ගැටලුව තෝරන්න. සේවාව සක්‍රීය වූ විට සුදුසු උපදේශකයෙකු සම්බන්ධ කරනු ඇත.',
              'உங்கள் பிரச்சினையைத் தேர்ந்தெடுங்கள். சேவை செயல்படும்போது பொருத்தமான நிபுணர் இணைக்கப்படுவார்.',
            ])}
          </Text>

          <View style={{ gap: 10 }}>
            {(Object.keys(SPECIALTIES) as Specialty[]).map(key => {
              const active = category === key;
              const appearance = CATEGORY_APPEARANCE[key];
              return (
                <Pressable
                  key={key}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  onPress={() => setCategory(key)}
                  style={({ pressed }) => [
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      backgroundColor: active ? C.primaryLight : C.surface,
                      borderColor: active ? C.primary : C.border,
                      borderWidth: 1,
                      borderRadius: 15,
                      paddingHorizontal: 13,
                      paddingVertical: 12,
                      minHeight: 70,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View style={{
                    width: 48,
                    height: 48,
                    borderRadius: 13,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: dark ? appearance.darkBackground : appearance.lightBackground,
                  }}>
                    <Ionicons
                      name={appearance.icon}
                      color={dark ? appearance.darkColor : appearance.lightColor}
                      size={25}
                    />
                  </View>
                  <Text style={{
                    flex: 1,
                    color: C.text,
                    fontSize: 14,
                    lineHeight: 22,
                    fontWeight: active ? '800' : '600',
                  }}>
                    {tr(SPECIALTIES[key])}
                  </Text>
                  <Ionicons
                    name={active ? 'checkmark-circle' : 'radio-button-off'}
                    size={23}
                    color={active ? C.primary : C.textSecondary}
                  />
                </Pressable>
              );
            })}
          </View>

          {CONSULTATION_DEMO
            ? primary(
                tr([
                  'Start demo chat',
                  'ආදර්ශ කතාබහ ආරම්භ කරන්න',
                  'மாதிரி உரையாடலைத் தொடங்கு',
                ]),
                () => setPhase('waiting'),
                !category,
              )
            : status !== 'signedIn'
              ? primary(
                  tr([
                    'Sign in',
                    'පිවිසෙන්න',
                    'உள்நுழைக',
                  ]),
                  () =>
                    router.push('/login'),
                )
              : primary(
                  tr([
                    'Connect to an expert',
                    'විශේෂඥයා සමඟ සම්බන්ධ වන්න',
                    'நிபுணருடன் இணைக',
                  ]),
                  () => undefined,
                  true,
                )}
        </>
      )}

      {/* MATCHING LOADER */}
      {phase === 'waiting' && (
        <View style={{ ...card, alignItems: 'center', paddingVertical: 26, gap: 16 }}>
          <ConsultationLoadingVisual
            service="remote"
            title={tr([
              'Preparing demo consultation',
              'ආදර්ශ කතාබහ සකස් කරමින්',
              'மாதிரி ஆலோசனை தயாராகிறது',
            ])}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => setPhase('choose')}
            style={{ paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: C.border }}
          >
            <Text style={{ color: C.textSecondary, fontSize: 13, fontWeight: '600' }}>
              {tr(['Cancel', 'අවලංගු කරන්න', 'ரத்துசெய்'])}
            </Text>
          </Pressable>
        </View>
      )}

      {/* RESUME CONSULTATION */}

      {phase === 'chat' && (
        <View style={card}>
          <Text style={title}>
            {tr([
              'Your consultation',
              'ඔබේ උපදේශනය',
              'உங்கள் ஆலோசனை',
            ])}
          </Text>

          <Text style={body}>
            {tr([
              'Return to your current demo conversation.',
              'ඔබේ ආදර්ශ කතාබහට නැවත යන්න.',
              'உங்கள் மாதிரி உரையாடலுக்குத் திரும்புங்கள்.',
            ])}
          </Text>

          {primary(
            tr([
              'Open chat',
              'කතාබහ විවෘත කරන්න',
              'உரையாடலைத் திற',
            ]),
            () => setChatVisible(true),
          )}
        </View>
      )}

      {/* RATE VOLUNTEER */}

      {phase === 'rate' && (
        <View style={card}>
          <Text style={title}>
            {tr([
              'Rate the demo consultation',
              'ආදර්ශ උපදේශනය ඇගයීම',
              'மாதிரி ஆலோசனையை மதிப்பிடு',
            ])}
          </Text>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 7,
            }}
          >
            {[1, 2, 3, 4, 5].map(n => (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={
                  String(n) + '/5'
                }
                accessibilityState={{
                  selected: rating === n,
                }}
                onPress={() => setRating(n)}
                style={{ padding: 5 }}
              >
                <Ionicons
                  name={
                    rating >= n
                      ? 'star'
                      : 'star-outline'
                  }
                  size={30}
                  color={C.gold}
                />
              </Pressable>
            ))}
          </View>

          <TextInput
            multiline
            value={feedback}
            onChangeText={setFeedback}
            maxLength={500}

            placeholder={tr([
              'Optional feedback',
              'විකල්ප අදහස්',
              'விருப்ப கருத்து',
            ])}

            placeholderTextColor={
              C.textSecondary
            }

            style={{
              minHeight: 80,
              color: C.text,
              padding: 12,
              borderWidth: 1,
              borderColor: C.border,
              borderRadius: 12,
            }}
          />

          {primary(
            tr([
              'Finish demo rating',
              'ආදර්ශ ඇගයීම අවසන් කරන්න',
              'மாதிரி மதிப்பீட்டை முடி',
            ]),
            () => {
              setPhase('done');
              setFeedback('');
            },
            !rating,
          )}

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setPhase('done');
              setFeedback('');
            }}
          >
            <Text
              style={{
                color: C.textSecondary,
                textAlign: 'center',
              }}
            >
              {tr([
                'Skip',
                'මඟ හරින්න',
                'தவிர்',
              ])}
            </Text>
          </Pressable>
        </View>
      )}

      {/* CONSULTATION COMPLETE */}

      {phase === 'done' && (
        <View
          style={{
            ...card,
            alignItems: 'center',
          }}
        >
          <Ionicons
            name="checkmark-circle-outline"
            size={45}
            color={C.success}
          />

          <Text style={title}>
            {tr([
              'Demo completed',
              'ආදර්ශය අවසන්',
              'மாதிரி முடிந்தது',
            ])}
          </Text>

          <Text style={body}>
            {tr([
              'No real consultation or rating was submitted.',
              'සැබෑ උපදේශනයක් හෝ ඇගයීමක් යවා නැත.',
              'உண்மையான ஆலோசனையோ மதிப்பீடோ சமர்ப்பிக்கப்படவில்லை.',
            ])}
          </Text>

          {primary(
            tr([
              'Start again',
              'නැවත ආරම්භ කරන්න',
              'மீண்டும் தொடங்கு',
            ]),
            () => {
              clearVoiceFiles();

              setMessages([]);
              setPhotos([]);
              setDraft('');
              setRating(0);
              setFeedback('');
              setAttachAssessment(false);

              setPhase('choose');
            },
          )}
        </View>
      )}

      {/* ==================================
          FULL-SCREEN CHAT INTERFACE
      ================================== */}

      <Modal
        visible={
          chatVisible &&
          phase === 'chat'
        }

        animationType="slide"
        presentationStyle="fullScreen"

        onRequestClose={closeChat}
      >
        <SafeAreaView
          style={{
            flex: 1,
            backgroundColor: C.header,
          }}

          edges={[
            'top',
            'bottom',
            'left',
            'right',
          ]}
        >
          <StatusBar style="light" />

          <KeyboardAvoidingView
            style={{
              flex: 1,
              backgroundColor: C.background,
            }}

            behavior={
              Platform.OS === 'ios'
                ? 'padding'
                : undefined
            }
          >

            {/* CHAT HEADER */}

            <View
              style={[
                chat.header,
                {
                  backgroundColor: C.header,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr([
                  'Back',
                  'ආපසු',
                  'பின்',
                ])}

                onPress={closeChat}

                style={chat.touch}
              >
                <Ionicons
                  name="arrow-back"
                  size={23}
                  color={C.onHeader}
                />
              </Pressable>

              <View
                style={[
                  chat.avatar,
                  {
                    backgroundColor:
                      C.primaryLight,
                  },
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={23}
                  color={C.primary}
                />
              </View>

              <View
                style={{
                  flex: 1,
                  gap: 3,
                }}
              >
                <Text
                  numberOfLines={1}

                  style={{
                    color: C.onHeader,
                    fontSize: 16,
                    fontWeight: '800',
                  }}
                >
                  {tr([
                    'Agricultural expert',
                    'කෘෂිකාර්මික විශේෂඥ',
                    'விவசாய நிபுணர்',
                  ])}
                </Text>

                <Text
                  numberOfLines={1}

                  style={{
                    color: C.onHeader,
                    fontSize: 11,
                    opacity: 0.85,
                  }}
                >
                  {category
                    ? tr(
                        SPECIALTIES[category],
                      )
                    : ''}

                  {' · '}

                  {tr([
                    'Demo',
                    'ආදර්ශය',
                    'மாதிரி',
                  ])}
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"

                accessibilityLabel={tr([
                  'Consultation menu',
                  'උපදේශන මෙනුව',
                  'ஆலோசனை பட்டி',
                ])}

                accessibilityState={{
                  expanded: chatMenu,
                }}

                disabled={
                  voicePhase !== 'idle'
                }

                onPress={() => {
                  Keyboard.dismiss();

                  setAttachmentMenu(false);

                  setChatMenu(value => !value);
                }}

                style={chat.touch}
              >
                <Ionicons
                  name="ellipsis-vertical"
                  size={22}
                  color={C.onHeader}
                />
              </Pressable>
            </View>

            {/* MORE OPTIONS MENU */}

            {chatMenu && (
              <View
                style={[
                  chat.menu,
                  {
                    backgroundColor:
                      C.surface,

                    borderColor: C.border,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  style={chat.menuRow}

                  onPress={() => {
                    player.pause();

                    setChatMenu(false);
                    setChatVisible(false);

                    onFieldVisit();
                  }}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={22}
                    color={C.primary}
                  />

                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: C.text,
                        fontWeight: '700',
                      }}
                    >
                      {tr([
                        'Book a field visit',
                        'ක්ෂේත්‍ර සංචාරයක් වෙන් කරන්න',
                        'வயல் பார்வையை முன்பதிவு செய்',
                      ])}
                    </Text>

                    <Text
                      style={{
                        color: C.textSecondary,
                        fontSize: 12,
                      }}
                    >
                      {tr([
                        'Visit Fee Applies',
                        'සංචාර ගාස්තුවක් අදාළ වේ',
                        'வயல் பார்வைக் கட்டணம் உண்டு',
                      ])}
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  accessibilityRole="button"

                  disabled={
                    !messages.some(
                      message =>
                        message.sender ===
                        'farmer',
                    )
                  }

                  onPress={finishChat}

                  style={[
                    chat.menuRow,
                    {
                      opacity: messages.some(
                        message =>
                          message.sender ===
                          'farmer',
                      )
                        ? 1
                        : 0.45,
                    },
                  ]}
                >
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={22}
                    color={C.primary}
                  />

                  <Text
                    style={{
                      color: C.text,
                      fontWeight: '700',
                      flex: 1,
                    }}
                  >
                    {tr([
                      'End consultation',
                      'උපදේශනය අවසන් කරන්න',
                      'ஆலோசனையை முடி',
                    ])}
                  </Text>
                </Pressable>
              </View>
            )}

            {/* DEMO STATUS */}

            <View
              style={[
                chat.demoBar,
                {
                  backgroundColor:
                    C.primaryLight,
                },
              ]}
            >
              <Ionicons
                name="information-circle-outline"
                size={15}
                color={C.primary}
              />

              <Text
                style={{
                  color: C.text,
                  fontSize: 11,
                  flex: 1,
                }}
              >
                {tr([
                  'Demo • Messages and photos are not sent to a real expert.',
                  'ආදර්ශය • පණිවිඩ සහ ඡායාරූප සැබෑ උපදේශකයෙකුට යවන්නේ නැත.',
                  'மாதிரி • செய்திகள், படங்கள் உண்மையான நிபுணருக்கு அனுப்பப்படாது.',
                ])}
              </Text>
            </View>

            {/* ==================================
                CONVERSATION
            ================================== */}

            <ScrollView
              ref={scroll}
              style={{ flex: 1 }}
              contentContainerStyle={
                chat.thread
              }

              keyboardShouldPersistTaps="handled"

              showsVerticalScrollIndicator={
                false
              }

              onContentSizeChange={() =>
                scrollToLatest()
              }

              onLayout={() =>
                scrollToLatest(false)
              }
            >
              <View
                style={[
                  chat.datePill,
                  {
                    backgroundColor:
                      C.surface,

                    borderColor: C.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: C.textSecondary,
                    fontSize: 11,
                    fontWeight: '600',
                  }}
                >
                  {tr([
                    'Today',
                    'අද',
                    'இன்று',
                  ])}
                </Text>
              </View>

              {messages.map(message => {
                const mine =
                  message.sender === 'farmer';

                return (
                  <View
                    key={message.id}

                    style={[
                      chat.bubble,
                      {
                        alignSelf: mine
                          ? 'flex-end'
                          : 'flex-start',

                        backgroundColor: mine
                          ? C.userBubble
                          : C.surface,

                        borderColor: mine
                          ? C.primaryLight
                          : C.border,

                        borderBottomRightRadius:
                          mine ? 5 : 17,

                        borderBottomLeftRadius:
                          mine ? 17 : 5,
                      },
                    ]}
                  >

                    {/* PHOTO MESSAGE */}

                    {message.photos.map(
                      (uri, index) => (
                        <Pressable
                          key={uri + index}

                          accessibilityRole="button"

                          accessibilityLabel={tr([
                            'Open photo',
                            'ඡායාරූපය විවෘත කරන්න',
                            'படத்தைத் திற',
                          ])}

                          onPress={() =>
                            setPreview(uri)
                          }
                        >
                          <Image
                            source={{ uri }}
                            style={
                              chat.messageImage
                            }
                            resizeMode="cover"
                          />
                        </Pressable>
                      ),
                    )}

                    {/* ASSESSMENT ATTACHMENT */}

                    {message.assessment && (
                      <View
                        style={[
                          chat.report,
                          {
                            backgroundColor:
                              C.surface,

                            borderColor:
                              C.border,
                          },
                        ]}
                      >
                        <Ionicons
                          name="document-text-outline"
                          color={C.primary}
                          size={24}
                        />

                        <View
                          style={{ flex: 1 }}
                        >
                          <Text
                            style={{
                              color: C.text,
                              fontWeight: '700',
                            }}
                          >
                            {tr([
                              'Field assessment',
                              'ක්ෂේත්‍ර ඇගයීම',
                              'வயல் மதிப்பீடு',
                            ])}
                          </Text>

                          <Text
                            style={{
                              color:
                                C.textSecondary,

                              fontSize: 11,
                            }}
                          >
                            {tr([
                              'Preview only',
                              'ආදර්ශය පමණි',
                              'மாதிரி மட்டுமே',
                            ])}
                          </Text>
                        </View>
                      </View>
                    )}

                    {/* VOICE MESSAGE */}

                    {message.voice &&
                      voiceBubble(
                        message.voice,
                      )}

                    {/* TEXT MESSAGE */}

                    {!!message.text && (
                      <Text
                        selectable

                        style={{
                          color: C.text,
                          fontSize: 15,
                          lineHeight: 21,
                        }}
                      >
                        {message.text}
                      </Text>
                    )}

                    {/* TIMESTAMP */}

                    <View style={chat.meta}>
                      <Text
                        style={{
                          color:
                            C.textSecondary,
                          fontSize: 10,
                        }}
                      >
                        {timeLabel(
                          message.createdAt,
                        )}
                      </Text>

                      {mine && (
                        <Ionicons
                          name="phone-portrait-outline"
                          size={12}
                          color={C.textSecondary}

                          accessibilityLabel={tr([
                            'Local demo message',
                            'දේශීය ආදර්ශ පණිවිඩය',
                            'உள்ளூர் மாதிரி செய்தி',
                          ])}
                        />
                      )}
                    </View>
                  </View>
                );
              })}

              {/* TYPING INDICATOR */}

              {typing && (
                <View
                  style={[
                    chat.bubble,
                    {
                      alignSelf:
                        'flex-start',

                      backgroundColor:
                        C.surface,

                      borderColor: C.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: C.textSecondary,
                      fontSize: 12,
                    }}
                  >
                    {tr([
                      'Demo expert is typing…',
                      'ආදර්ශ විශේෂඥයා ලියමින්…',
                      'மாதிரி நிபுணர் தட்டச்சு செய்கிறார்…',
                    ])}
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* ==================================
                ATTACHMENT OPTIONS
            ================================== */}

            {attachmentMenu && (
              <View
                style={[
                  chat.attachPanel,
                  {
                    backgroundColor:
                      C.surface,

                    borderColor: C.border,
                  },
                ]}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent:
                      'space-between',
                  }}
                >
                  <Text
                    style={{
                      color: C.text,
                      fontWeight: '700',
                    }}
                  >
                    {tr([
                      'Add attachment',
                      'ඇමුණුමක් එක් කරන්න',
                      'இணைப்பைச் சேர்',
                    ])}
                  </Text>

                  <Pressable
                    accessibilityRole="button"

                    accessibilityLabel={tr([
                      'Close',
                      'වසන්න',
                      'மூடு',
                    ])}

                    onPress={() =>
                      setAttachmentMenu(false)
                    }

                    style={chat.touch}
                  >
                    <Ionicons
                      name="close"
                      size={20}
                      color={C.textSecondary}
                    />
                  </Pressable>
                </View>

                <View
                  style={chat.attachOptions}
                >
                  {(
                    [true, false] as const
                  ).map(camera => (
                    <Pressable
                      key={String(camera)}
                      accessibilityRole="button"

                      disabled={
                        picking ||
                        photos.length >= MAX_PHOTOS
                      }

                      onPress={() =>
                        void pickPhotos(camera)
                      }

                      style={[
                        chat.attachOption,
                        {
                          opacity:
                            picking ||
                            photos.length >=
                              MAX_PHOTOS
                              ? 0.45
                              : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          chat.attachIcon,
                          {
                            backgroundColor:
                              C.primaryLight,
                          },
                        ]}
                      >
                        <Ionicons
                          name={
                            camera
                              ? 'camera-outline'
                              : 'images-outline'
                          }
                          color={C.primary}
                          size={25}
                        />
                      </View>

                      <Text
                        style={{
                          color: C.text,
                          fontSize: 12,
                          textAlign: 'center',
                        }}
                      >
                        {camera
                          ? tr([
                              'Camera',
                              'කැමරාව',
                              'கேமரா',
                            ])
                          : tr([
                              'Gallery',
                              'ඡායාරූප',
                              'படங்கள்',
                            ])}
                      </Text>
                    </Pressable>
                  ))}

                  {assessmentPhotoCount > 0 && (
                    <Pressable
                      accessibilityRole="button"

                      onPress={() => {
                        setAttachAssessment(true);
                        setAttachmentMenu(false);
                      }}

                      style={chat.attachOption}
                    >
                      <View
                        style={[
                          chat.attachIcon,
                          {
                            backgroundColor:
                              C.primaryLight,
                          },
                        ]}
                      >
                        <Ionicons
                          name="document-text-outline"
                          color={C.primary}
                          size={25}
                        />
                      </View>

                      <Text
                        style={{
                          color: C.text,
                          fontSize: 12,
                          textAlign: 'center',
                        }}
                      >
                        {tr([
                          'Assessment',
                          'ඇගයීම',
                          'மதிப்பீடு',
                        ])}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            )}

            {/* ==================================
                MESSAGE COMPOSER
            ================================== */}

            <View
              style={[
                chat.composerArea,
                {
                  backgroundColor:
                    C.surface,

                  borderTopColor:
                    C.border,
                },
              ]}
            >

              {/* SELECTED PHOTO PREVIEWS */}

              {(
                photos.length > 0 ||
                attachAssessment
              ) && (
                <View
                  style={{
                    gap: 7,
                    paddingHorizontal: 10,
                    paddingTop: 9,
                  }}
                >
                  <Text
                    style={{
                      color: C.textSecondary,
                      fontSize: 11,
                    }}
                  >
                    {tr([
                      'Ready to send',
                      'යැවීමට සූදානම්',
                      'அனுப்பத் தயார்',
                    ])}

                    {' · '}

                    {photos.length}/{MAX_PHOTOS}
                  </Text>

                  <ScrollView
                    horizontal

                    keyboardShouldPersistTaps="handled"

                    showsHorizontalScrollIndicator={
                      false
                    }
                  >
                    {photos.map(uri => (
                      <View
                        key={uri}
                        style={{
                          marginRight: 9,
                        }}
                      >
                        <Pressable
                          accessibilityRole="button"

                          accessibilityLabel={tr([
                            'Preview photo',
                            'ඡායාරූපය බලන්න',
                            'படத்தைப் பார்க்க',
                          ])}

                          onPress={() =>
                            setPreview(uri)
                          }
                        >
                          <Image
                            source={{ uri }}
                            style={
                              chat.attachmentPreview
                            }
                          />
                        </Pressable>

                        <Pressable
                          accessibilityRole="button"

                          accessibilityLabel={tr([
                            'Remove photo',
                            'ඡායාරූපය ඉවත් කරන්න',
                            'படத்தை அகற்று',
                          ])}

                          disabled={picking}

                          onPress={() =>
                            setPhotos(current =>
                              current.filter(
                                value =>
                                  value !== uri,
                              ),
                            )
                          }

                          style={chat.removePhoto}
                        >
                          <Ionicons
                            name="close"
                            size={13}
                            color="#FFFFFF"
                          />
                        </Pressable>
                      </View>
                    ))}

                    {attachAssessment && (
                      <Pressable
                        accessibilityRole="button"

                        accessibilityLabel={tr([
                          'Remove assessment',
                          'ඇගයීම ඉවත් කරන්න',
                          'மதிப்பீட்டை அகற்று',
                        ])}

                        style={[
                          chat.attachmentPreview,
                          {
                            backgroundColor:
                              C.primaryLight,

                            alignItems: 'center',

                            justifyContent:
                              'center',
                          },
                        ]}

                        onPress={() =>
                          setAttachAssessment(false)
                        }
                      >
                        <Ionicons
                          name="document-text-outline"
                          size={25}
                          color={C.primary}
                        />

                        <Text
                          style={{
                            color: C.text,
                            fontSize: 10,
                          }}
                        >
                          ×
                        </Text>
                      </Pressable>
                    )}
                  </ScrollView>
                </View>
              )}

              {/* VOICE MESSAGE PREVIEW */}

              {voiceDraft && (
                <View
                  style={[
                    chat.voiceDraft,
                    {
                      backgroundColor:
                        C.background,

                      borderColor:
                        C.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: C.textSecondary,
                      fontSize: 11,
                      fontWeight: '600',
                    }}
                  >
                    {tr([
                      'Voice message preview',
                      'හඬ පණිවිඩය පෙරදසුන',
                      'குரல் செய்தி முன்னோட்டம்',
                    ])}
                  </Text>

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <View
                      style={{ flex: 1 }}
                    >
                      {voiceBubble(voiceDraft)}
                    </View>

                    <Pressable
                      accessibilityRole="button"

                      accessibilityLabel={tr([
                        'Discard recording',
                        'පටිගත කිරීම ඉවත් කරන්න',
                        'பதிவை நீக்கு',
                      ])}

                      onPress={
                        discardVoiceDraft
                      }

                      style={chat.touch}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={21}
                        color={C.error}
                      />
                    </Pressable>
                  </View>
                </View>
              )}

              {/* ==================================
                  RECORDING MODE
              ================================== */}

              {voicePhase !== 'idle' ? (
                <View
                  style={chat.recordingRow}
                >
                  {/* CANCEL RECORDING */}

                  <Pressable
                    accessibilityRole="button"

                    accessibilityLabel={tr([
                      'Cancel recording',
                      'පටිගත කිරීම අවලංගු කරන්න',
                      'பதிவை ரத்துசெய்',
                    ])}

                    disabled={
                      voicePhase !== 'recording'
                    }

                    onPress={() =>
                      void stopVoice(false)
                    }

                    style={chat.touch}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={23}
                      color={C.error}
                    />
                  </Pressable>

                  {/* RECORDING DURATION */}

                  <View
                    style={{
                      flex: 1,
                      gap: 3,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 7,
                      }}
                    >
                      <View
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: 5,
                          backgroundColor:
                            C.error,
                        }}
                      />

                      <Text
                        style={{
                          color: C.text,
                          fontWeight: '800',
                          fontVariant: [
                            'tabular-nums',
                          ],
                        }}
                      >
                        {formatDuration(
                          recorderState.durationMillis,
                        )}
                      </Text>
                    </View>

                    <Text
                      style={{
                        color: C.textSecondary,
                        fontSize: 11,
                      }}
                    >
                      {voicePhase === 'recording'
                        ? tr([
                            'Recording · tap stop to review',
                            'පටිගත කරමින් · පෙරදසුනට නවත්වන්න',
                            'பதிவு செய்கிறது · பார்க்க நிறுத்து',
                          ])
                        : tr([
                            'Please wait…',
                            'කරුණාකර රැඳී සිටින්න…',
                            'காத்திருக்கவும்…',
                          ])}
                    </Text>
                  </View>

                  {/* STOP RECORDING BUTTON */}

                  <Pressable
                    accessibilityRole="button"

                    accessibilityLabel={tr([
                      'Stop and review',
                      'නවතා පෙරදසුන බලන්න',
                      'நிறுத்தி முன்னோட்டம் பார்',
                    ])}

                    disabled={
                      voicePhase !== 'recording'
                    }

                    onPress={() =>
                      void stopVoice(true)
                    }

                    style={[
                      chat.send,
                      {
                        backgroundColor:
                          C.primary,
                      },
                    ]}
                  >
                    {voicePhase === 'recording'
                      ? (
                        <Ionicons
                          name="stop"
                          size={21}
                          color={
                            dark
                              ? C.header
                              : '#FFFFFF'
                          }
                        />
                      )
                      : (
                        <ActivityIndicator
                          color={
                            dark
                              ? C.header
                              : '#FFFFFF'
                          }
                        />
                      )}
                  </Pressable>
                </View>
              ) : (

                /* NORMAL MESSAGE INPUT */

                <View style={chat.composer}>
                  <View
                    style={[
                      chat.inputWrap,
                      {
                        backgroundColor:
                          C.background,

                        borderColor:
                          C.border,
                      },
                    ]}
                  >

                    {/* ATTACHMENT BUTTON */}

                    <Pressable
                      accessibilityRole="button"

                      accessibilityLabel={tr([
                        'Add attachment',
                        'ඇමුණුමක් එක් කරන්න',
                        'இணைப்பைச் சேர்',
                      ])}

                      accessibilityState={{
                        expanded: attachmentMenu,
                      }}

                      onPress={() => {
                        Keyboard.dismiss();

                        setChatMenu(false);

                        setAttachmentMenu(
                          value => !value,
                        );
                      }}

                      style={chat.touch}
                    >
                      <Ionicons
                        name="add-circle-outline"
                        size={25}
                        color={C.primary}
                      />
                    </Pressable>

                    {/* MESSAGE TEXT INPUT */}

                    <TextInput
                      value={draft}
                      onChangeText={setDraft}

                      multiline
                      maxLength={2000}

                      onFocus={() => {
                        setChatMenu(false);
                        setAttachmentMenu(false);
                      }}

                      placeholder={tr([
                        'Message',
                        'පණිවිඩය',
                        'செய்தி',
                      ])}

                      placeholderTextColor={
                        C.textSecondary
                      }

                      style={[
                        chat.input,
                        {
                          color: C.text,
                        },
                      ]}
                    />

                    {/* CAMERA SHORTCUT */}

                    <Pressable
                      accessibilityRole="button"

                      accessibilityLabel={tr([
                        'Take photo',
                        'ඡායාරූපයක් ගන්න',
                        'படம் எடு',
                      ])}

                      disabled={
                        picking ||
                        photos.length >= MAX_PHOTOS
                      }

                      onPress={() =>
                        void pickPhotos(true)
                      }

                      style={[
                        chat.touch,
                        {
                          opacity:
                            picking ||
                            photos.length >= MAX_PHOTOS
                              ? 0.5
                              : 1,
                        },
                      ]}
                    >
                      <Ionicons
                        name="camera-outline"
                        size={22}
                        color={C.textSecondary}
                      />
                    </Pressable>
                  </View>

                  {/* SEND OR MICROPHONE */}

                  <Pressable
                    accessibilityRole="button"

                    accessibilityLabel={
                      hasContent
                        ? tr([
                            'Send demo message',
                            'ආදර්ශ පණිවිඩය යවන්න',
                            'மாதிரி செய்தியை அனுப்பு',
                          ])
                        : tr([
                            'Record voice message',
                            'හඬ පණිවිඩය පටිගත කරන්න',
                            'குரல் செய்தியைப் பதிவு செய்',
                          ])
                    }

                    disabled={picking}

                    onPress={
                      hasContent
                        ? send
                        : () => void startVoice()
                    }

                    style={[
                      chat.send,
                      {
                        backgroundColor:
                          C.primary,

                        opacity:
                          picking ? 0.45 : 1,
                      },
                    ]}
                  >
                    {picking ? (
                      <ActivityIndicator
                        size="small"

                        color={
                          dark
                            ? C.header
                            : '#FFFFFF'
                        }
                      />
                    ) : (
                      <Ionicons
                        name={
                          hasContent
                            ? 'send'
                            : 'mic'
                        }

                        size={22}

                        color={
                          dark
                            ? C.header
                            : '#FFFFFF'
                        }
                      />
                    )}
                  </Pressable>
                </View>
              )}
            </View>

            {/* ==================================
                FULL-SCREEN PHOTO PREVIEW
                CORRECTED
            ================================== */}

            {preview && (
              <View
                style={{
                  position: 'absolute',

                  top: 0,
                  bottom: 0,
                  left: 0,
                  right: 0,

                  backgroundColor:
                    '#101714',

                  zIndex: 20,

                  padding: 12,
                }}
              >
                <Pressable
                  accessibilityRole="button"

                  accessibilityLabel={tr([
                    'Close photo',
                    'ඡායාරූපය වසන්න',
                    'படத்தை மூடு',
                  ])}

                  style={{
                    alignSelf: 'flex-end',
                    padding: 12,
                  }}

                  onPress={() =>
                    setPreview(null)
                  }
                >
                  <Ionicons
                    name="close-circle"
                    color="#FFFFFF"
                    size={32}
                  />
                </Pressable>

                <Image
                  source={{ uri: preview }}

                  resizeMode="contain"

                  style={{
                    flex: 1,
                    width: '100%',
                  }}
                />
              </View>
            )}

          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

// ==========================================
// STYLES
// ==========================================

const chat = StyleSheet.create({
  header: {
    minHeight: 65,

    paddingVertical: 8,
    paddingHorizontal: 8,

    flexDirection: 'row',
    alignItems: 'center',

    gap: 8,
  },

  touch: {
    minWidth: 42,
    minHeight: 44,

    alignItems: 'center',
    justifyContent: 'center',
  },

  avatar: {
    width: 40,
    height: 40,

    borderRadius: 14,

    alignItems: 'center',
    justifyContent: 'center',
  },

  demoBar: {
    paddingVertical: 7,
    paddingHorizontal: 12,

    flexDirection: 'row',
    alignItems: 'center',

    gap: 6,
  },

  thread: {
    paddingHorizontal: 12,
    paddingVertical: 16,

    gap: 9,

    flexGrow: 1,
  },

  datePill: {
    alignSelf: 'center',

    paddingHorizontal: 13,
    paddingVertical: 6,

    borderRadius: 12,
    borderWidth: 1,

    marginBottom: 8,
  },

  bubble: {
    maxWidth: '85%',
    minWidth: 86,

    padding: 10,

    borderRadius: 17,
    borderWidth: 1,

    gap: 5,
  },

  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',

    gap: 4,
  },

  messageImage: {
    width: 225,
    maxWidth: '100%',

    height: 160,

    borderRadius: 11,
  },

  report: {
    flexDirection: 'row',
    alignItems: 'center',

    gap: 8,

    padding: 8,

    borderRadius: 10,
    borderWidth: 1,
  },

  menu: {
    borderBottomWidth: 1,

    paddingHorizontal: 12,
    paddingVertical: 5,
  },

  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',

    gap: 12,

    minHeight: 49,

    paddingVertical: 8,
  },

  attachPanel: {
    borderTopWidth: 1,

    padding: 12,

    gap: 8,
  },

  attachOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',

    gap: 10,
  },

  attachOption: {
    minWidth: 76,

    flex: 1,

    alignItems: 'center',

    gap: 6,

    padding: 8,
  },

  attachIcon: {
    width: 48,
    height: 48,

    borderRadius: 15,

    alignItems: 'center',
    justifyContent: 'center',
  },

  // ========================================
  // VOICE STYLES
  // ========================================

  voiceBubble: {
    flexDirection: 'row',
    alignItems: 'center',

    gap: 9,

    minWidth: 188,
    maxWidth: '100%',
  },

  voicePlay: {
    width: 40,
    height: 40,

    borderRadius: 14,

    alignItems: 'center',
    justifyContent: 'center',
  },

  voiceTrack: {
    height: 5,

    borderRadius: 4,

    overflow: 'hidden',
  },

  voiceDraft: {
    marginHorizontal: 9,
    marginTop: 9,

    borderWidth: 1,
    borderRadius: 13,

    padding: 9,

    gap: 5,
  },

  recordingRow: {
    flexDirection: 'row',
    alignItems: 'center',

    padding: 9,

    gap: 8,

    minHeight: 64,
  },

  // ========================================
  // MESSAGE COMPOSER
  // ========================================

  composerArea: {
    borderTopWidth: 1,
  },

  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',

    gap: 7,

    padding: 8,
  },

  inputWrap: {
    flex: 1,

    flexDirection: 'row',
    alignItems: 'flex-end',

    minHeight: 48,

    borderRadius: 22,
    borderWidth: 1,

    paddingHorizontal: 2,
  },

  input: {
    flex: 1,

    minHeight: 44,
    maxHeight: 116,

    fontSize: 15,

    paddingVertical: 12,
    paddingHorizontal: 2,

    textAlignVertical: 'center',
  },

  send: {
    width: 48,
    height: 48,

    borderRadius: 18,

    alignItems: 'center',
    justifyContent: 'center',
  },

  attachmentPreview: {
    width: 66,
    height: 66,

    borderRadius: 10,
  },

  removePhoto: {
    position: 'absolute',

    top: 2,
    right: 2,

    padding: 4,

    borderRadius: 11,

    backgroundColor: '#17221D',
  },
});