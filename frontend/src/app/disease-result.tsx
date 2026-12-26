import React, {
  useEffect,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import Ionicons from '@expo/vector-icons/Ionicons';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import { StatusBar } from 'expo-status-bar';

import {
  useTranslation,
} from '@/context/LanguageContext';
import { useAppTheme } from '@/context/ThemeContext';
import { useSession } from '@/context/SessionContext';
import { getDetectionResult, getDiseaseGuidance, type DiseaseGuidance } from '@/services/detectionApi';

// ========================================
// THEME CONFIGURATION
// ========================================

const LIGHT = {
  background: '#F5F8F2',
  surface: '#FFFFFF',
  text: '#172D21',
  muted: '#65756A',
  primary: '#176B42',
  primaryLight: '#E5F1E1',
  border: '#DFE7DB',
  gold: '#B98222',
  goldLight: '#FBF0D9',
  severity: '#D8A13A',
  button: '#176B42',
};

const DARK: typeof LIGHT = {
  background: '#111D17',
  surface: '#203128',
  text: '#F0F5ED',
  muted: '#B4C3B7',
  primary: '#A4D795',
  primaryLight: '#2B4835',
  border: '#384D3F',
  gold: '#ECC369',
  goldLight: '#453B25',
  severity: '#E7B74F',
  button: '#176B42',
};

// ========================================
// LANGUAGE SUPPORT
// ========================================

const COPY = {
  en: {
    title: 'Analysis Result',
    uploaded: 'Uploaded leaf',
    information: 'Disease & Care Information',
    symptoms: 'Symptoms',
    causes: 'Causes',
    management: 'Care & Recommendations',
    prevention: 'Prevention',
    expert: 'Need expert guidance?',
    expertBody: 'Open the volunteer consultation preview. Live volunteer messaging is not connected yet.',
    consult: 'Consult Volunteer',
    scan: 'Scan Another Leaf',
    save: 'Save Report',
    unavailable: 'Not available yet',
    back: 'Go back',
    theme: 'Change theme',
    noImage: 'No leaf photo selected',
  },

  si: {
    title: 'විශ්ලේෂණ ප්‍රතිඵල',
    uploaded: 'උඩුගත කළ වී පත්‍රය',
    information: 'රෝග තොරතුරු සහ උපදෙස්',
    symptoms: 'රෝග ලක්ෂණ',
    causes: 'රෝගයට හේතු',
    management: 'රැකවරණය හා නිර්දේශ',
    prevention: 'රෝග වැළැක්වීම',
    expert: 'විශේෂඥ උපදෙස් අවශ්‍යද?',
    expertBody: 'උපදේශන සේවාවේ පෙරදසුන විවෘත කරන්න. සජීවී පණිවිඩ සේවාව තවම සම්බන්ධ නැත.',
    consult: 'උපදේශනය ලබාගන්න',
    scan: 'තවත් පත්‍රයක් පරීක්ෂා කරන්න',
    save: 'වාර්තාව සුරකින්න',
    unavailable: 'තවම ලබාගත නොහැක',
    back: 'ආපසු',
    theme: 'තේමාව වෙනස් කරන්න',
    noImage: 'පත්‍ර ඡායාරූපයක් තෝරා නැත',
  },

  ta: {
    title: 'பகுப்பாய்வு முடிவு',
    uploaded: 'பதிவேற்றிய நெல் இலை',
    information: 'நோய் தகவல் மற்றும் பராமரிப்பு',
    symptoms: 'அறிகுறிகள்',
    causes: 'காரணங்கள்',
    management: 'பராமரிப்பு மற்றும் பரிந்துரைகள்',
    prevention: 'தடுப்பு முறைகள்',
    expert: 'நிபுணர் உதவி தேவையா?',
    expertBody: 'தன்னார்வலர் ஆலோசனை முன்னோட்டத்தைத் திறக்கவும். நேரடி செய்திச் சேவை இன்னும் இணைக்கப்படவில்லை.',
    consult: 'ஆலோசனை பெறுங்கள்',
    scan: 'மற்றொரு இலையை ஸ்கேன் செய்க',
    save: 'அறிக்கையை சேமி',
    unavailable: 'இன்னும் கிடைக்கவில்லை',
    back: 'பின்செல்',
    theme: 'தீமை மாற்றவும்',
    noImage: 'இலைப் படம் தேர்வு செய்யப்படவில்லை',
  },
};

const LIVE_COPY = {
  en: {
    preliminary: 'Preliminary AI result. Not a confirmed diagnosis.',
    condition: 'Possible condition',
    severity: 'Estimated discoloration',
    severityNote: 'Experimental image-color estimate, not validated disease severity. Field-wide spread has not been assessed.',
    partial: 'Disease prediction received. Leaf assessment incomplete.',
    unknown: 'Unavailable',
    noResult: 'No active result. Scan a leaf to begin.',
    inconclusive: 'Inconclusive — further review needed',
    review: 'Seek expert review before treatment.',
    notProvided: 'No guidance available for this item.',
    loading: 'Getting disease guidance…',
    guidanceFailed: 'Unable to load guidance. The prediction is still shown.',
    retry: 'Try again',
    signIn: 'Sign in',
    signInNote: 'Sign in is required to save a report. Report saving is not connected yet.',
    saveUnavailable: 'Report storage is not connected yet. No report has been saved.',
  },
  si: {
    preliminary: 'මූලික AI ප්‍රතිඵලයකි. තහවුරු කළ රෝග නිර්ණයක් නොවේ.',
    condition: 'විය හැකි තත්ත්වය',
    severity: 'ඇස්තමේන්තුගත වර්ණ වෙනස',
    severityNote: 'මෙය පර්යේෂණාත්මක වර්ණ ඇස්තමේන්තුවකි. තහවුරු කළ රෝග තීව්‍රතාවක් හෝ මුළු කුඹුරේ පැතිරීමක් නොවේ.',
    partial: 'රෝග අනාවැකිය ලැබුණි. පත්‍ර ඇගයීම අසම්පූර්ණයි.',
    unknown: 'නොදනී',
    noResult: 'සක්‍රිය ප්‍රතිඵලයක් නැත. පත්‍රයක් පරීක්ෂා කරන්න.',
    inconclusive: 'තහවුරු කළ නොහැක — වැඩිදුර පරීක්ෂාව අවශ්‍යයි',
    review: 'ප්‍රතිකාරයට පෙර විශේෂඥ උපදෙස් ලබාගන්න.',
    notProvided: 'මෙම කරුණට උපදෙස් ලබාගත නොහැක.',
    loading: 'රෝග උපදෙස් ලබාගනිමින්…',
    guidanceFailed: 'උපදෙස් ලබාගත නොහැක. අනාවැකිය තවම පෙන්වයි.',
    retry: 'නැවත උත්සාහ කරන්න',
    signIn: 'පිවිසෙන්න',
    signInNote: 'වාර්තාව සුරැකීමට පිවිසීම අවශ්‍යයි. සුරැකීමේ සේවාව තවම සම්බන්ධ නැත.',
    saveUnavailable: 'වාර්තා සුරැකීම තවම සම්බන්ධ නැත. වාර්තාවක් සුරැකී නැත.',
  },
  ta: {
    preliminary: 'ஆரம்ப AI முடிவு. உறுதிப்படுத்தப்பட்ட நோயறிதல் அல்ல.',
    condition: 'சாத்தியமான நிலை',
    severity: 'மதிப்பிடப்பட்ட நிறமாற்றம்',
    severityNote: 'இது பரிசோதனை நிற மதிப்பீடு. உறுதிப்படுத்தப்பட்ட நோய் தீவிரம் அல்ல; வயல் முழுவதும் பரவல் மதிப்பிடப்படவில்லை.',
    partial: 'நோய் கணிப்பு கிடைத்தது. இலை மதிப்பீடு முழுமையடையவில்லை.',
    unknown: 'கிடைக்கவில்லை',
    noResult: 'செயலில் உள்ள முடிவு இல்லை. இலையை ஸ்கேன் செய்யவும்.',
    inconclusive: 'உறுதிப்படுத்த முடியவில்லை — மேலதிக ஆய்வு தேவை',
    review: 'சிகிச்சைக்கு முன் நிபுணர் ஆலோசனை பெறுங்கள்.',
    notProvided: 'இந்த விடயத்திற்கான வழிகாட்டல் கிடைக்கவில்லை.',
    loading: 'நோய் வழிகாட்டலைப் பெறுகிறது…',
    guidanceFailed: 'வழிகாட்டலைப் பெற முடியவில்லை. கணிப்பு இன்னும் காட்டப்படுகிறது.',
    retry: 'மீண்டும் முயற்சி',
    signIn: 'உள்நுழைக',
    signInNote: 'அறிக்கையை சேமிக்க உள்நுழைய வேண்டும். சேமிப்பு இன்னும் இணைக்கப்படவில்லை.',
    saveUnavailable: 'அறிக்கை சேமிப்பு இன்னும் இணைக்கப்படவில்லை. அறிக்கை சேமிக்கப்படவில்லை.',
  },
};

type SectionKey =
  | 'symptoms'
  | 'causes'
  | 'management'
  | 'prevention';

type IconName =
  keyof typeof Ionicons.glyphMap;

// ========================================
// MAIN SCREEN
// ========================================

export default function DiseaseResultScreen() {
  const { resultId } = useLocalSearchParams<{ resultId?: string }>();
  const result = getDetectionResult(resultId);
  const imageUri = result?.imageUri;
  const { status: sessionStatus } = useSession();

  const router = useRouter();

  const { language } = useTranslation();

  const { dark, toggleTheme } = useAppTheme();

  const [expanded, setExpanded] =
    useState<SectionKey | null>('symptoms');

  const C = dark ? DARK : LIGHT;

  const s = createStyles(C);

  const copy =
    COPY[language] ?? COPY.en;

  const labels = LIVE_COPY[language] ?? LIVE_COPY.en;
  const disease = result?.disease;
  const inconclusive = result?.inconclusive ?? false;
  const severity = result?.severityPercent ?? null;
  const guidanceKey = disease && !inconclusive ? disease + ':' + language : '';
  const [retry, setRetry] = useState(0);
  const [guidanceState, setGuidanceState] = useState<{
    key: string;
    data?: DiseaseGuidance;
    failed?: boolean;
  }>({ key: '' });

  useEffect(() => {
    if (!disease || inconclusive) return;
    const controller = new AbortController();
    setGuidanceState({ key: guidanceKey });
    getDiseaseGuidance(disease, language, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setGuidanceState({ key: guidanceKey, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setGuidanceState({ key: guidanceKey, failed: true });
      });
    return () => controller.abort();
  }, [disease, inconclusive, guidanceKey, language, retry]);

  const guidance = guidanceState.key === guidanceKey ? guidanceState.data : undefined;
  const guidanceFailed = guidanceState.key === guidanceKey && guidanceState.failed;

  const diseaseTitle = inconclusive ? labels.inconclusive
    : guidance?.status === 'available' && guidance.name ? guidance.name
    : disease || labels.noResult;

  const sectionText = (items: string[]): string =>
    items.length ? items.map(item => '• ' + item).join('\n\n') : labels.notProvided;

  const sections: {
    key: SectionKey;
    title: string;
    description: string;
    icon: IconName;
  }[] = [
    {
      key: 'symptoms',
      title: copy.symptoms,
      description: sectionText(guidance?.symptoms ?? []),
      icon: 'leaf-outline',
    },
    {
      key: 'causes',
      title: copy.causes,
      description: guidance?.cause || labels.notProvided,
      icon: 'flask-outline',
    },
    {
      key: 'management',
      title: copy.management,
      description: sectionText(guidance?.management ?? []),
      icon: 'book-outline',
    },
    {
      key: 'prevention',
      title: copy.prevention,
      description: sectionText(guidance?.prevention ?? []),
      icon: 'shield-checkmark-outline',
    },
  ];

  return (
    <SafeAreaView style={s.screen}>
      <StatusBar
        style={dark ? 'light' : 'dark'}
      />

      {/* HEADER */}

      <View style={s.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.back}
          style={s.headerButton}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }}
        >
          <Ionicons
            name="arrow-back"
            size={23}
            color={C.primary}
          />
        </Pressable>

        <Text style={s.headerTitle}>
          {copy.title}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.theme}
          style={s.headerButton}
          onPress={toggleTheme}
        >
          <Ionicons
            name={
              dark
                ? 'sunny-outline'
                : 'moon-outline'
            }
            size={21}
            color={C.primary}
          />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.content}
      >
        {/* ASSESSMENT STATUS */}

        <View style={s.demoNotice}>
          <Ionicons
            name="information-circle-outline"
            size={19}
            color={C.primary}
          />

          <Text style={s.demoText}>
            {result ? labels.preliminary : labels.noResult}
          </Text>
        </View>

        {/* UPLOADED LEAF IMAGE */}

        <View style={s.imageCard}>
          {imageUri ? (
            <Image
              source={{
                uri: imageUri,
              }}
              resizeMode="cover"
              style={s.leafImage}
            />
          ) : (
            <View style={s.placeholder}>
              <Ionicons
                name="leaf-outline"
                size={45}
                color={C.primary}
              />

              <Text style={s.mutedText}>
                {copy.noImage}
              </Text>
            </View>
          )}

          {imageUri && (
            <View style={s.imageLabel}>
              <Ionicons
                name="image-outline"
                size={15}
                color="#FFFFFF"
              />

              <Text style={s.imageLabelText}>
                {copy.uploaded}
              </Text>
            </View>
          )}
        </View>

        {/* REAL DISEASE RESULT */}

        {result && <View style={s.card}>
          <View style={s.diseaseRow}>
            <View style={s.diseaseIcon}>
              <Ionicons
                name="leaf"
                size={28}
                color={C.gold}
              />
            </View>

            <View style={s.flex}>
              <Text style={s.mutedText}>
                {labels.condition}
              </Text>

              <Text style={s.diseaseName}>
                {diseaseTitle}
              </Text>

              {result?.status === 'partial' && (
                <Text style={s.scientificName}>{labels.partial}</Text>
              )}
            </View>
          </View>

          <View style={s.divider} />

          {/* EXPERIMENTAL COLOR ESTIMATE */}

          <View style={s.severityHeader}>
            <View style={s.severityLabel}>
              <Ionicons
                name="analytics-outline"
                size={19}
                color={C.gold}
              />

              <Text style={s.severityTitle}>
                {labels.severity}
              </Text>
            </View>

            <Text style={s.severityValue}>
              {severity !== null ? severity.toFixed(1) + '%' : labels.unknown}
            </Text>
          </View>

          {severity !== null && (
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={labels.severity}
            accessibilityValue={{
              min: 0,
              max: 100,
              now: severity,
            }}
            style={s.progressTrack}
          >
            <View
              style={[
                s.progressFill,
                {
                  width: `${severity}%` as `${number}%`,
                },
              ]}
            />
          </View>

          )}
          <Text style={s.severityNote}>
            {labels.severityNote}
          </Text>
        </View>

        }

        {/* DISEASE INFORMATION */}

        <View style={s.sectionHeading}>
          <Ionicons
            name="book-outline"
            size={23}
            color={C.primary}
          />

          <Text style={s.sectionTitle}>
            {copy.information}
          </Text>
        </View>

        {!result || inconclusive ? (
          <Text style={s.mutedText}>{labels.review}</Text>
        ) : guidanceFailed ? (
          <View style={s.card}>
            <Text style={s.mutedText}>{labels.guidanceFailed}</Text>
            <Pressable accessibilityRole="button" style={s.consultButton} onPress={() => setRetry(n => n + 1)}>
              <Text style={s.consultText}>{labels.retry}</Text>
            </Pressable>
          </View>
        ) : !guidance ? (
          <View style={s.card}>
            <ActivityIndicator color={C.primary} />
            <Text style={s.mutedText}>{labels.loading}</Text>
          </View>
        ) : guidance.status === 'not_available' ? (
          <Text style={s.mutedText}>{guidance.message || labels.notProvided}</Text>
        ) : (
        <View style={s.sectionList}>
          {sections.map(section => {
            const isExpanded =
              expanded === section.key;

            return (
              <View
                key={section.key}
                style={s.informationCard}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    expanded: isExpanded,
                  }}
                  onPress={() =>
                    setExpanded(
                      isExpanded
                        ? null
                        : section.key
                    )
                  }
                  style={s.sectionButton}
                >
                  <View style={s.sectionIcon}>
                    <Ionicons
                      name={section.icon}
                      size={21}
                      color={C.primary}
                    />
                  </View>

                  <Text style={s.informationTitle}>
                    {section.title}
                  </Text>

                  <Ionicons
                    name={
                      isExpanded
                        ? 'chevron-up'
                        : 'chevron-down'
                    }
                    size={17}
                    color={C.muted}
                  />
                </Pressable>

                {isExpanded && (
                  <Text style={s.sectionBody}>
                    {section.description}
                  </Text>
                )}
              </View>
            );
          })}
        </View>

        )}
        {guidance?.disclaimer ? <Text style={s.severityNote}>{guidance.disclaimer}</Text> : null}
        {guidance?.expertGuidance ? <Text style={s.severityNote}>{guidance.expertGuidance}</Text> : null}

        {/* VOLUNTEER GUIDANCE */}

        <View style={s.expertCard}>
          <View style={s.expertTop}>
            <View style={s.expertIcon}>
              <Ionicons
                name="headset-outline"
                size={27}
                color={C.primary}
              />
            </View>

            <View style={s.flex}>
              <Text style={s.expertTitle}>
                {copy.expert}
              </Text>

              <Text style={s.expertDescription}>
                {copy.expertBody}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            style={s.consultButton}
            onPress={() => router.push('/volunteer-consultation')}
          >
            <Text style={s.consultText}>
              {copy.consult}
            </Text>

            <Ionicons
              name="arrow-forward"
              size={18}
              color={C.primary}
            />
          </Pressable>
        </View>
      </ScrollView>

      {/* BOTTOM ACTIONS */}

      <View style={s.bottomActions}>
        <Pressable
          accessibilityRole="button"
          disabled={!result || sessionStatus === 'loading'}
          accessibilityState={{ disabled: !result || sessionStatus === 'loading' }}
          onPress={() => {
            if (sessionStatus !== 'signedIn') {
              Alert.alert(labels.signIn, labels.signInNote, [
                { text: copy.back, style: 'cancel' },
                { text: labels.signIn, onPress: () => router.push('/login') },
              ]);
              return;
            }
            Alert.alert(copy.unavailable, labels.saveUnavailable);
          }}
          style={s.saveButton}
        >
          <Ionicons
            name="document-text-outline"
            size={20}
            color={C.primary}
          />

          <Text style={s.saveText}>
            {copy.save}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.replace('/paddy-check')
          }
          style={s.scanButton}
        >
          <Ionicons
            name="scan-outline"
            size={20}
            color="#FFFFFF"
          />

          <Text style={s.scanText}>
            {copy.scan}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// ========================================
// PROFESSIONAL STYLES
// ========================================

const createStyles = (
  C: typeof LIGHT
) => StyleSheet.create({
  flex: {
    flex: 1,
  },

  screen: {
    flex: 1,
    backgroundColor: C.background,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: C.border,
    gap: 12,
  },

  headerButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: C.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: C.text,
  },

  content: {
    paddingHorizontal: 13,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 14,
  },

  demoNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.primaryLight,
    borderRadius: 11,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 8,
  },

  demoText: {
    flex: 1,
    color: C.primary,
    fontSize: 11,
    lineHeight: 17,
  },

  imageCard: {
    height: 205,
    borderRadius: 19,
    overflow: 'hidden',
    backgroundColor: C.primaryLight,
  },

  leafImage: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },

  imageLabel: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    backgroundColor: 'rgba(5,45,25,0.82)',
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 6,
  },

  imageLabelText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },

  card: {
    backgroundColor: C.surface,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 19,
    padding: 15,
  },

  diseaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  diseaseIcon: {
    width: 55,
    height: 55,
    borderRadius: 16,
    backgroundColor: C.goldLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  mutedText: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 18,
  },

  diseaseName: {
    fontSize: 24,
    fontWeight: '900',
    color: C.text,
    marginTop: 3,
  },

  scientificName: {
    fontSize: 12,
    fontStyle: 'italic',
    color: C.muted,
    marginTop: 4,
  },

  divider: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 17,
  },

  severityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  severityLabel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  severityTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
  },

  severityValue: {
    fontSize: 24,
    fontWeight: '900',
    color: C.gold,
  },

  progressTrack: {
    height: 9,
    marginTop: 13,
    backgroundColor: C.border,
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: C.severity,
    borderRadius: 10,
  },

  severityNote: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 9,
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 5,
  },

  sectionTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: C.text,
  },

  sectionList: {
    gap: 9,
  },

  informationCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
    overflow: 'hidden',
  },

  sectionButton: {
    minHeight: 61,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 12,
  },

  sectionIcon: {
    width: 37,
    height: 37,
    borderRadius: 11,
    backgroundColor: C.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  informationTitle: {
    flex: 1,
    color: C.text,
    fontWeight: '700',
    fontSize: 14,
  },

  sectionBody: {
    fontSize: 13,
    lineHeight: 22,
    color: C.muted,
    paddingHorizontal: 15,
    paddingBottom: 16,
  },

  expertCard: {
    backgroundColor: C.primaryLight,
    borderRadius: 17,
    padding: 15,
    gap: 14,
  },

  expertTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  expertIcon: {
    width: 49,
    height: 49,
    backgroundColor: C.surface,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },

  expertTitle: {
    color: C.text,
    fontSize: 15,
    fontWeight: '800',
  },

  expertDescription: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },

  consultButton: {
    backgroundColor: C.surface,
    borderRadius: 11,
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
  },

  consultText: {
    fontSize: 13,
    color: C.primary,
    fontWeight: '700',
    flexShrink: 1,
  },

  bottomActions: {
    flexDirection: 'row',
    backgroundColor: C.surface,
    borderTopWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 9,
  },

  saveButton: {
    flex: 1,
    minHeight: 53,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.primary,
    borderRadius: 13,
    paddingHorizontal: 8,
    paddingVertical: 9,
    gap: 6,
  },

  saveText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '700',
    color: C.primary,
  },

  scanButton: {
    flex: 1.4,
    minHeight: 53,
    backgroundColor: C.button,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 8,
  },

  scanText: {
    flexShrink: 1,
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
    textAlign: 'center',
  },
});