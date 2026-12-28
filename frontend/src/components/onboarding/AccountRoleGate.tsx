import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useRootNavigationState, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from 'react';
import {
  AccessibilityInfo, ActivityIndicator, Alert, Animated, Easing, Image,
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import { useSession } from '@/context/SessionContext';
import VolunteerEntryFlow from '@/components/onboarding/VolunteerEntryFlow';
import VolunteerWorkspaceScreen from '@/screens/VolunteerWorkspaceScreen';
import { appConfig } from '@/constants/config';

// UI preference only. Never use this value to authorize volunteer access.
const KEY = 'agrilingo:account-entry:v1';
const FIELD = require('../../assets/onboarding/paddy-field.jpg');
const GRAPHICS = require('../../assets/dashboard/service-icons.png');

type Copy = readonly [string, string, string];
type Role = 'farmer' | 'volunteer';
type Preference = Role | 'guest';
type Page = 'loading' | 'choose' | 'farmer' | 'volunteer' | 'workspace' | 'closed';
type Icon = keyof typeof Ionicons.glyphMap;
const T = {
  tagline: ['Your smart farming assistant', 'ඔබේ ස්මාර්ට් ගොවිතැන් සහායකයා', 'உங்கள் திறன்மிகு விவசாய உதவியாளர்'],
  welcome: ['Welcome to Govi Saviya!', 'ගොවි සවියට සාදරයෙන් පිළිගනිමු!', 'கொவி சவியவிற்கு வரவேற்கிறோம்!'],
  choose: ['How would you like to use the app?', 'ඔබ යෙදුම භාවිත කරන්නේ කෙසේද?', 'செயலியை எவ்வாறு பயன்படுத்த விரும்புகிறீர்கள்?'],
  farmer: ['I am a farmer', 'මම ගොවියෙක්', 'நான் ஒரு விவசாயி'],
  farmerBody: ['Crop health, fertilizer and farming support', 'වගා සෞඛ්‍යය, පොහොර සහ ගොවිතැන් සහාය', 'பயிர் நலம், உரம் மற்றும் விவசாய உதவி'],
  volunteer: ['I am a volunteer', 'මම ස්වේච්ඡා උපදේශකයෙක්', 'நான் ஒரு தன்னார்வலர்'],
  volunteerBody: ['Help farmers through chat and field visits', 'පණිවිඩ සහ කුඹුරු හමු මගින් ගොවීන්ට සහාය වන්න', 'உரையாடல் மற்றும் வயல் பார்வை மூலம் விவசாயிகளுக்கு உதவுங்கள்'],
  continue: ['Continue', 'ඉදිරියට යන්න', 'தொடரவும்'],
  change: ['Change account type', 'ගිණුම් වර්ගය වෙනස් කරන්න', 'கணக்கு வகையை மாற்றவும்'],
  farmerAccess: ['Farmer access', 'ගොවි පිවිසුම', 'விவசாயி அணுகல்'],
  signedInAs: ['Signed in as a farmer', 'ගොවියෙකු ලෙස පිවිසී ඇත', 'விவசாயியாக உள்நுழைந்துள்ளீர்கள்'],
  continueFarmer: ['Continue to farmer dashboard', 'ගොවි මුල් පිටුවට යන්න', 'விவசாயி முகப்புக்குத் தொடரவும்'],
  login: ['Sign in', 'පිවිසෙන්න', 'உள்நுழையவும்'],
  register: ['Create an account', 'ගිණුමක් සාදන්න', 'கணக்கை உருவாக்கவும்'],
  guest: ['Continue as guest', 'අමුත්තෙකු ලෙස ඉදිරියට යන්න', 'விருந்தினராகத் தொடரவும்'],
  guestHelp: ['Explore public farming services without an account.', 'ගිණුමක් නොමැතිව පොදු ගොවි සේවා භාවිත කරන්න.', 'கணக்கு இல்லாமல் பொது விவசாய சேவைகளைப் பயன்படுத்துங்கள்.'],
  volunteerAccess: ['Volunteer access', 'ස්වේච්ඡා උපදේශක පිවිසුම', 'தன்னார்வலர் அணுகல்'],
  back: ['Back', 'ආපසු', 'பின்'],
  logoutTitle: ['Switch account type?', 'ගිණුම් වර්ගය මාරු කරන්නද?', 'கணக்கு வகையை மாற்றவா?'],
  logoutBody: ['You will be signed out of the current farmer account before choosing another account type.', 'වෙනත් ගිණුම් වර්ගයක් තෝරා ගැනීමට පෙර වත්මන් ගොවි ගිණුමෙන් ඉවත් විය යුතුය.', 'வேறு கணக்கு வகையைத் தேர்ந்தெடுக்கும் முன் தற்போதைய விவசாயி கணக்கிலிருந்து வெளியேற வேண்டும்.'],
  cancel: ['Cancel', 'අවලංගු කරන්න', 'ரத்துசெய்'],
  accessError: ['Could not complete that action. Please try again.', 'එම ක්‍රියාව සම්පූර්ණ කළ නොහැක. නැවත උත්සාහ කරන්න.', 'அந்தச் செயலை முடிக்க முடியவில்லை. மீண்டும் முயலவும்.'],
  storageError: ['Your choice could not be saved. You can still continue.', 'ඔබේ තේරීම සුරැකිය නොහැකි විය. ඉදිරියට යා හැක.', 'உங்கள் தேர்வைச் சேமிக்க முடியவில்லை. தொடர்ந்து பயன்படுத்தலாம்.'],
  switch: ['Switch account type', 'ගිණුම් වර්ගය මාරු කරන්න', 'கணக்கு வகையை மாற்றவும்'],
  loading: ['Preparing your account options', 'ගිණුම් විකල්ප සූදානම් කරයි', 'கணக்கு விருப்பங்கள் தயாராகின்றன'],
} as const;

function validPreference(value: string | null): Preference | null {
  return value === 'farmer' || value === 'guest' || value === 'volunteer' ? value : null;
}

type AccountRoleContextValue = { openAccountPicker: () => void };
const AccountRoleContext = createContext<AccountRoleContextValue | null>(null);

export function useAccountRole() {
  const value = useContext(AccountRoleContext);
  if (!value) throw new Error('useAccountRole requires AccountRoleGate');
  return value;
}

// Reuses the farmer (row 2, column 4) and agricultural volunteer
// (row 3, column 1) from the existing 4 x 3 dashboard sprite sheet.
function RoleArt({ role, size = 90 }: { role: Role; size?: number }) {
  const row = role === 'farmer' ? 1 : 2;
  const column = role === 'farmer' ? 3 : 0;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size * 0.22, overflow: 'hidden', backgroundColor: '#E3E8D7' }}>
      <Image accessible={false} source={GRAPHICS} resizeMode="stretch"
        style={{ position: 'absolute', width: size * 4, height: size * 3, left: -column * size, top: -row * size }} />
    </View>
  );
}

export default function AccountRoleGate({ children }: { children: ReactNode }) {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const { status, user, logout } = useSession();
  const navigation = useRootNavigationState();
  const tr = useCallback((copy: Copy) => copy[language === 'si' ? 1 : language === 'ta' ? 2 : 0], [language]);
  const s = useMemo(() => styles(C), [C]);
  const [preference, setPreference] = useState<Preference | null | undefined>(undefined);
  const [page, setPage] = useState<Page>('loading');
  const [selected, setSelected] = useState<Role | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const motion = useRef(new Animated.Value(1)).current;
  const [reduced, setReduced] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(KEY).then(value => {
      if (alive) setPreference(validPreference(value));
    }).catch(() => { if (alive) setPreference(null); });
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (alive) setReduced(value);
    }).catch(() => { if (alive) setReduced(true); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { alive = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    if (status === 'loading' || preference === undefined || page !== 'loading') return;
    // Always show the chooser, even if a valid farmer session was restored.
    // Account preference is not an authenticated role.
    setSelected(
      status === 'signedIn' ? 'farmer' :
      preference === 'volunteer' ? 'volunteer' :
      preference === 'farmer' || preference === 'guest' ? 'farmer' : null
    );
    setPage('choose');
  }, [status, preference, page]);

  useEffect(() => {
    if (page === 'closed' || page === 'loading' || reduced !== false) {
      motion.setValue(1);
      return;
    }
    motion.setValue(0);
    const animation = Animated.timing(motion, {
      toValue: 1, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [page, reduced, motion]);

  const store = useCallback(async (next: Preference) => {
    try { await AsyncStorage.setItem(KEY, next); }
    catch { Alert.alert(tr(T.storageError)); }
    setPreference(next);
  }, [tr]);

  const openAccountPicker = useCallback(() => {
    if (lock.current || status === 'loading') return;
    setSelected(status === 'signedIn' ? 'farmer' : null);
    setPage('choose');
  }, [status]);

  async function confirmRole(role: Role, signOutFarmer: boolean) {
    if (lock.current || status === 'loading') return;
    lock.current = true;
    setBusy(true);
    try {
      // A real farmer session is never reused as volunteer authentication.
      if (signOutFarmer) await logout();
      await store(role);
      setPage(role === 'farmer' && status === 'signedIn' ? 'closed' : role);
    } catch {
      Alert.alert(tr(T.accessError));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function continueRole() {
    if (!selected || lock.current || status === 'loading') return;
    if (selected === 'volunteer' && status === 'signedIn') {
      Alert.alert(tr(T.logoutTitle), tr(T.logoutBody), [
        { text: tr(T.cancel), style: 'cancel' },
        { text: tr(T.switch), onPress: () => void confirmRole('volunteer', true) },
      ]);
      return;
    }
    void confirmRole(selected, false);
  }

  async function enterFarmer(destination: '/login' | '/register' | '/') {
    if (!navigation?.key || lock.current || status !== 'signedOut') return;
    lock.current = true;
    setBusy(true);
    try {
      await store(destination === '/' ? 'guest' : 'farmer');
      // Keep the public root screen in the stack for normal back navigation.
      if (destination === '/') router.replace('/' as Href);
      else router.push(destination as Href);
      setPage('closed');
    } catch { Alert.alert(tr(T.accessError)); }
    finally { lock.current = false; setBusy(false); }
  }

  function back() {
    if (busy) return;
    if (page === 'workspace') { setPage('volunteer'); return; }
    if (page === 'farmer' || page === 'volunteer') { setSelected(null); setPage('choose'); }
  }

  function action(label: Copy, icon: Icon, onPress: () => void, outline = false, disabled = false) {
    return (
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || disabled }}
        disabled={busy || disabled} onPress={onPress}
        style={({ pressed }) => [s.action, outline && s.outline, (pressed || busy || disabled) && { opacity: 0.50 }]}>
        <Ionicons name={icon} size={23} color={outline ? C.primary : C.onHeader} />
        <Text style={[s.actionText, outline && { color: C.primary }]}>{tr(label)}</Text>
        {!disabled && <Ionicons name="chevron-forward" size={20} color={outline ? C.primary : C.onHeader} />}
      </Pressable>
    );
  }

  const ctx = useMemo(() => ({ openAccountPicker }), [openAccountPicker]);
  return (
    <AccountRoleContext.Provider value={ctx}>
      {/* Keep Expo Router mounted while the entry modal is displayed. */}
      {children}
      <Modal visible={page !== 'closed'} animationType="fade" presentationStyle="fullScreen"
        onRequestClose={back}>
        <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
          <StatusBar style={dark ? 'light' : 'dark'} />
          {page === 'workspace' ? (
            <VolunteerWorkspaceScreen onExit={() => setPage('volunteer')} />
          ) : page === 'loading' ? (
            <View style={s.loading}>
              <ActivityIndicator color={C.primary} size="large" />
              <Text style={s.body}>{tr(T.loading)}</Text>
            </View>
          ) : (
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
              <View style={s.hero}>
                <Image accessible={false} source={FIELD} resizeMode="cover" style={s.heroImage} />
                <LinearGradient colors={['rgba(8,48,31,0.58)', '#103D2B']} style={s.heroGradient}>
                  {page !== 'choose' && <Pressable accessibilityRole="button" accessibilityLabel={tr(T.back)} onPress={back} disabled={busy} style={s.back}>
                    <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
                  </Pressable>}
                  <View style={s.brandIcon}><Ionicons name="leaf" size={34} color="#E8C875" /></View>
                  <Text style={s.brand}>Govi Saviya <Text style={s.ai}>AI</Text></Text>
                  <Text style={s.tagline}>{tr(T.tagline)}</Text>
                </LinearGradient>
              </View>
              <Animated.View style={[s.panel, { opacity: motion, transform: [{ translateY: motion.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>
                {page === 'choose' ? (
                  <>
                    <Text style={s.heading}>{tr(T.welcome)}</Text>
                    <Text style={s.body}>{tr(T.choose)}</Text>
                    {status === 'signedIn' && (
                      <View style={s.notice}>
                        <Ionicons name="person-circle-outline" size={27} color={C.primary} />
                        <View style={{ flex: 1, gap: 4 }}>
                          <Text style={s.roleTitle}>{tr(T.signedInAs)}</Text>
                          {!!user?.fullName && <Text style={s.body}>{user.fullName}</Text>}
                        </View>
                      </View>
                    )}
                    {(['farmer', 'volunteer'] as const).map(role => {
                      const active = selected === role;
                      return (
                        <Pressable key={role} accessibilityRole="radio" accessibilityState={{ checked: active, disabled: busy }}
                          disabled={busy} onPress={() => setSelected(role)}
                          style={[s.role, active && { borderColor: C.primary, backgroundColor: C.primaryLight }]}>
                          <RoleArt role={role} />
                          <View style={s.roleContent}>
                            <Text style={s.roleTitle}>{tr(T[role])}</Text>
                            <Text style={s.body}>{tr(role === 'farmer' ? T.farmerBody : T.volunteerBody)}</Text>
                          </View>
                          <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'}
                            size={25} color={active ? C.primary : C.textSecondary} />
                        </Pressable>
                      );
                    })}
                    {action(status === 'signedIn' && selected === 'farmer' ? T.continueFarmer : T.continue, 'arrow-forward', continueRole, false, !selected || status === 'loading')}
                  </>
                ) : page === 'farmer' ? (
                  <>
                    <View style={s.roleIntro}><RoleArt role="farmer" size={104} /><Text style={s.heading}>{tr(T.farmerAccess)}</Text></View>
                    {action(T.login, 'log-in-outline', () => void enterFarmer('/login'), false, !navigation?.key || status !== 'signedOut')}
                    {action(T.register, 'person-add-outline', () => void enterFarmer('/register'), true, !navigation?.key || status !== 'signedOut')}
                    <View style={s.guestBox}>
                      {action(T.guest, 'arrow-forward-circle-outline', () => void enterFarmer('/'), true, !navigation?.key || status !== 'signedOut')}
                      <Text style={s.caption}>{tr(T.guestHelp)}</Text>
                    </View>
                    {action(T.change, 'swap-horizontal-outline', back, true)}
                  </>
                ) : (
                  <>
                    <View style={s.roleIntro}><RoleArt role="volunteer" size={104} /><Text style={s.heading}>{tr(T.volunteerAccess)}</Text></View>
                    {status === 'signedOut' ? (
                      <VolunteerEntryFlow
                        onChangeRole={back}
                        onOpenWorkspace={() => {
                          if (__DEV__ && appConfig.useMockApi && status === 'signedOut') {
                            setPage('workspace');
                          }
                        }}
                      />
                    ) : (
                      <ActivityIndicator color={C.primary} />
                    )}
                  </>
                )}
                {busy && <ActivityIndicator color={C.primary} />}
              </Animated.View>
            </ScrollView>
            </KeyboardAvoidingView>
          )}
        </SafeAreaView>
      </Modal>
    </AccountRoleContext.Provider>
  );
}

// Optional: render <AccountTypeMenuButton /> inside the existing sidebar.
export function AccountTypeMenuButton({ onBeforeOpen }: { onBeforeOpen?: () => void }) {
  const { openAccountPicker } = useAccountRole();
  const { colors: C } = useAppTheme();
  const { language } = useTranslation();
  const label = T.switch[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      onPress={() => { onBeforeOpen?.(); openAccountPicker(); }}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
        minHeight: 52, borderRadius: 12, opacity: pressed ? 0.65 : 1,
        backgroundColor: C.primaryLight, marginVertical: 5,
      })}>
      <Ionicons name="swap-horizontal-outline" color={C.primary} size={24}/>
      <Text style={{ flex: 1, color: C.text, fontSize: 15, fontWeight: '700' }}>{label}</Text>
      <Ionicons name="chevron-forward" color={C.primary} size={19}/>
    </Pressable>
  );
}

const styles = (C: ReturnType<typeof useAppTheme>['colors']) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  loading: { flex: 1, gap: 18, alignItems: 'center', justifyContent: 'center', padding: 20 },
  content: { flexGrow: 1, paddingBottom: 28 },
  hero: { height: 218, overflow: 'hidden', backgroundColor: '#103D2B' },
  heroImage: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, width: '100%', height: '100%' },
  heroGradient: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18, gap: 8 },
  brandIcon: { width: 60, height: 60, borderRadius: 19, borderWidth: 1.5, borderColor: '#E8C875', backgroundColor: '#103D2B', alignItems: 'center', justifyContent: 'center' },
  brand: { color: '#FFFFFF', fontSize: 29, fontWeight: '900', textAlign: 'center' },
  ai: { color: '#E8C875' },
  tagline: { color: '#E6F0E7', fontSize: 14, textAlign: 'center' },
  back: { position: 'absolute', left: 12, top: 12, width: 44, height: 44, borderRadius: 15, backgroundColor: '#FFFFFF25', alignItems: 'center', justifyContent: 'center' },
  panel: { marginTop: -18, backgroundColor: C.background, borderTopLeftRadius: 23, borderTopRightRadius: 23, padding: 18, paddingTop: 24, gap: 16, flexGrow: 1 },
  heading: { color: C.text, fontWeight: '900', fontSize: 24, lineHeight: 33, textAlign: 'center' },
  body: { color: C.textSecondary, fontSize: 14, lineHeight: 21 },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 19, textAlign: 'center' },
  role: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: C.border, borderRadius: 19, padding: 12, gap: 11, minHeight: 117, backgroundColor: C.surface },
  roleContent: { flex: 1, gap: 5 },
  roleTitle: { fontSize: 17, lineHeight: 24, fontWeight: '800', color: C.text },
  roleIntro: { gap: 10, alignItems: 'center', paddingVertical: 8 },
  action: { minHeight: 54, padding: 13, alignItems: 'center', gap: 10, flexDirection: 'row', borderRadius: 15, backgroundColor: C.header },
  actionText: { flex: 1, fontSize: 15, lineHeight: 22, fontWeight: '800', textAlign: 'center', color: C.onHeader },
  outline: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  guestBox: { borderTopWidth: 1, borderTopColor: C.border, paddingTop: 17, gap: 9 },
  notice: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
});