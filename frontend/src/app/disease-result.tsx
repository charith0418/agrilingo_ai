import React, {
  useEffect,
  useState,
} from 'react';

import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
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

import AsyncStorage from
  '@react-native-async-storage/async-storage';

import {
  useTranslation,
} from '@/context/LanguageContext';

// ========================================
// THEME CONFIGURATION
// ========================================

const THEME_KEY =
  'agrilingo:settings:dashboard-theme';

type ThemeMode =
  | 'system'
  | 'light'
  | 'dark';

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
    demo: 'Preview mode — no AI model connected.',
    uploaded: 'Uploaded leaf',
    sample: 'Sample condition',
    disease: 'Rice Blast',
    severity: 'Example leaf severity',
    severityNote:
      'Illustrative value only. Your leaf has not been analyzed.',
    information: 'Disease & Care Information',
    symptoms: 'Symptoms',
    symptomsBody:
      'Diamond-shaped lesions with pale centers and brown edges may appear on leaves.',
    causes: 'Causes',
    causesBody:
      'Rice blast is caused by a fungus. Humidity and extended leaf wetness may encourage its spread.',
    management: 'Care & Recommendations',
    managementBody:
      'Monitor affected plants and obtain guidance from an agricultural officer before treatment.',
    prevention: 'Prevention',
    preventionBody:
      'Use healthy seed, suitable resistant varieties and locally recommended crop management practices.',
    expert: 'Need expert guidance?',
    expertBody:
      'Get support from an agricultural expert.',
    consult: 'Consult Volunteer',
    scan: 'Scan Another Leaf',
    save: 'Save Report',
    unavailable: 'Not available yet',
    saveNotice:
      'Live assessment and report saving are not connected yet.',
    consultNotice:
      'Volunteer consultation is not connected yet.',
    back: 'Go back',
    theme: 'Change theme',
    noImage: 'No leaf photo selected',
  },

  si: {
    title: 'විශ්ලේෂණ ප්‍රතිඵල',
    demo: 'ආදර්ශ ප්‍රතිඵලයකි — AI පද්ධතිය තවම සම්බන්ධ කර නැත.',
    uploaded: 'උඩුගත කළ වී පත්‍රය',
    sample: 'ආදර්ශ රෝග තත්ත්වය',
    disease: 'වී පිපිරුම් රෝගය',
    severity: 'ආදර්ශ රෝග තීව්‍රතාව',
    severityNote:
      'මෙය උදාහරණයක් පමණි. ඔබගේ පත්‍රය විශ්ලේෂණය කර නැත.',
    information: 'රෝග තොරතුරු සහ උපදෙස්',
    symptoms: 'රෝග ලක්ෂණ',
    symptomsBody:
      'පත්‍රවල ලා පැහැති මධ්‍යයක් සහ දුඹුරු දාර සහිත ලප ඇති විය හැක.',
    causes: 'රෝගයට හේතු',
    causesBody:
      'මෙය දිලීර රෝගයකි. අධික ආර්ද්‍රතාව රෝගය පැතිරීමට බලපෑ හැක.',
    management: 'රැකවරණය හා නිර්දේශ',
    managementBody:
      'වගාව නිරීක්ෂණය කර ප්‍රතිකාර කිරීමට පෙර කෘෂිකර්ම නිලධාරියෙකුගේ උපදෙස් ලබාගන්න.',
    prevention: 'රෝග වැළැක්වීම',
    preventionBody:
      'සෞඛ්‍ය සම්පන්න බීජ සහ සුදුසු රෝග ප්‍රතිරෝධී ප්‍රභේද භාවිත කරන්න.',
    expert: 'විශේෂඥ උපදෙස් අවශ්‍යද?',
    expertBody:
      'කෘෂිකාර්මික විශේෂඥ සහාය ලබාගන්න.',
    consult: 'උපදේශනය ලබාගන්න',
    scan: 'තවත් පත්‍රයක් පරීක්ෂා කරන්න',
    save: 'වාර්තාව සුරකින්න',
    unavailable: 'තවම ලබාගත නොහැක',
    saveNotice:
      'වාර්තා සුරැකීමේ සේවාව තවම සම්බන්ධ කර නැත.',
    consultNotice:
      'උපදේශන සේවාව තවම සම්බන්ධ කර නැත.',
    back: 'ආපසු',
    theme: 'තේමාව වෙනස් කරන්න',
    noImage: 'පත්‍ර ඡායාරූපයක් තෝරා නැත',
  },

  ta: {
    title: 'பகுப்பாய்வு முடிவு',
    demo: 'மாதிரி முடிவு — AI மாதிரி இணைக்கப்படவில்லை.',
    uploaded: 'பதிவேற்றிய நெல் இலை',
    sample: 'மாதிரி நோய்',
    disease: 'நெல் குலைநோய்',
    severity: 'மாதிரி நோய் தீவிரம்',
    severityNote:
      'இது ஓர் உதாரணம் மட்டுமே. உங்கள் இலை பகுப்பாய்வு செய்யப்படவில்லை.',
    information: 'நோய் தகவல் மற்றும் பராமரிப்பு',
    symptoms: 'அறிகுறிகள்',
    symptomsBody:
      'இலைகளில் பழுப்பு நிற விளிம்புகளுடன் வெளிர் நிறப் புள்ளிகள் தோன்றலாம்.',
    causes: 'காரணங்கள்',
    causesBody:
      'இது பூஞ்சையால் ஏற்படும் நோய். அதிக ஈரப்பதம் நோய் பரவலை அதிகரிக்கலாம்.',
    management: 'பராமரிப்பு மற்றும் பரிந்துரைகள்',
    managementBody:
      'பயிரை கண்காணித்து சிகிச்சைக்கு முன் விவசாய அதிகாரியின் ஆலோசனையைப் பெறுங்கள்.',
    prevention: 'தடுப்பு முறைகள்',
    preventionBody:
      'ஆரோக்கியமான விதைகள் மற்றும் பொருத்தமான நோய் எதிர்ப்பு வகைகளைப் பயன்படுத்துங்கள்.',
    expert: 'நிபுணர் உதவி தேவையா?',
    expertBody:
      'விவசாய நிபுணரின் உதவியைப் பெறுங்கள்.',
    consult: 'ஆலோசனை பெறுங்கள்',
    scan: 'மற்றொரு இலையை ஸ்கேன் செய்க',
    save: 'அறிக்கையை சேமி',
    unavailable: 'இன்னும் கிடைக்கவில்லை',
    saveNotice:
      'அறிக்கை சேமிப்பு சேவை இன்னும் இணைக்கப்படவில்லை.',
    consultNotice:
      'ஆலோசனை சேவை இன்னும் இணைக்கப்படவில்லை.',
    back: 'பின்செல்',
    theme: 'தீமை மாற்றவும்',
    noImage: 'இலைப் படம் தேர்வு செய்யப்படவில்லை',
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
  const { imageUri } =
    useLocalSearchParams<{
      imageUri?: string;
    }>();

  const router = useRouter();

  const { language } = useTranslation();

  const systemTheme = useColorScheme();

  const [themeMode, setThemeMode] =
    useState<ThemeMode>('system');

  const [expanded, setExpanded] =
    useState<SectionKey | null>('symptoms');

  const dark =
    themeMode === 'system'
      ? systemTheme === 'dark'
      : themeMode === 'dark';

  const C = dark ? DARK : LIGHT;

  const s = createStyles(C);

  const copy =
    COPY[language] ?? COPY.en;

  // Sample result for UI development.
  // Replace with actual backend data later.

  const sampleSeverity = 24.5;

  // Restore saved theme if available.

  useEffect(() => {
    let active = true;

    AsyncStorage
      .getItem(THEME_KEY)
      .then(value => {
        if (
          active &&
          (
            value === 'dark' ||
            value === 'light' ||
            value === 'system'
          )
        ) {
          setThemeMode(value);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = () => {
    setThemeMode(
      dark ? 'light' : 'dark'
    );
  };

  const sections: {
    key: SectionKey;
    title: string;
    description: string;
    icon: IconName;
  }[] = [
    {
      key: 'symptoms',
      title: copy.symptoms,
      description: copy.symptomsBody,
      icon: 'leaf-outline',
    },
    {
      key: 'causes',
      title: copy.causes,
      description: copy.causesBody,
      icon: 'flask-outline',
    },
    {
      key: 'management',
      title: copy.management,
      description: copy.managementBody,
      icon: 'book-outline',
    },
    {
      key: 'prevention',
      title: copy.prevention,
      description: copy.preventionBody,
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
        {/* DEMO STATUS */}

        <View style={s.demoNotice}>
          <Ionicons
            name="information-circle-outline"
            size={19}
            color={C.primary}
          />

          <Text style={s.demoText}>
            {copy.demo}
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

        {/* SAMPLE DISEASE RESULT */}

        <View style={s.card}>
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
                {copy.sample}
              </Text>

              <Text style={s.diseaseName}>
                {copy.disease}
              </Text>

              <Text style={s.scientificName}>
                Magnaporthe oryzae
              </Text>
            </View>
          </View>

          <View style={s.divider} />

          {/* SAMPLE SEVERITY */}

          <View style={s.severityHeader}>
            <View style={s.severityLabel}>
              <Ionicons
                name="analytics-outline"
                size={19}
                color={C.gold}
              />

              <Text style={s.severityTitle}>
                {copy.severity}
              </Text>
            </View>

            <Text style={s.severityValue}>
              {sampleSeverity}%
            </Text>
          </View>

          <View
            accessibilityRole="progressbar"
            accessibilityLabel={copy.severity}
            accessibilityValue={{
              min: 0,
              max: 100,
              now: sampleSeverity,
            }}
            style={s.progressTrack}
          >
            <View
              style={[
                s.progressFill,
                {
                  width: `${sampleSeverity}%`,
                },
              ]}
            />
          </View>

          <Text style={s.severityNote}>
            {copy.severityNote}
          </Text>
        </View>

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
            onPress={() =>
              Alert.alert(
                copy.unavailable,
                copy.consultNotice
              )
            }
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
          onPress={() =>
            Alert.alert(
              copy.unavailable,
              copy.saveNotice
            )
          }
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