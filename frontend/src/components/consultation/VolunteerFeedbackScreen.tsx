import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import type { DemoRequest } from '@/services/volunteerWorkspaceDemo';
import {
  eligibleFeedback, feedbackSummary, filteredFeedback,
  type DemoFeedback, type FeedbackKind, type StarValue,
} from '@/services/volunteerFeedbackDemo';

type Copy = readonly [string, string, string];
type Props = {
  requests: DemoRequest[];
  reviews: DemoFeedback[];
  onSimulateFeedback: (requestId: string, stars: StarValue, comment: string) => boolean;
};
const STARS: StarValue[] = [1,2,3,4,5];
const T = {
  title: ['Ratings & feedback', 'ඇගයීම් හා ප්‍රතිචාර', 'மதிப்பீடுகளும் பின்னூட்டமும்'],
  demo: ['Sample reviews only', 'ආදර්ශ ප්‍රතිචාර පමණි', 'மாதிரி மதிப்பீடுகள் மட்டும்'],
  notice: ['This is a practice dashboard. Real reviews must be submitted by the farmer after a completed service.', 'මෙය ආදර්ශ කාර්ය පුවරුවකි. සැබෑ ප්‍රතිචාර සේවාව අවසන් වූ පසු ගොවියා විසින් ලබාදිය යුතුය.', 'இது பயிற்சி பணியிடம். உண்மையான மதிப்பீட்டை சேவை முடிந்த பின் விவசாயியே அளிக்க வேண்டும்.'],
  average: ['Average rating', 'සාමාන්‍ය ඇගයීම', 'சராசரி மதிப்பீடு'],
  ratings: ['Ratings', 'ඇගයීම්', 'மதிப்பீடுகள்'],
  distribution: ['Rating breakdown', 'ඇගයීම් බෙදීම', 'மதிப்பீட்டுப் பிரிவு'],
  all: ['All', 'සියල්ල', 'அனைத்தும்'],
  chat: ['Online', 'මාර්ගගත', 'இணையம்'],
  visit: ['Field visits', 'කුඹුරු හමු', 'வயல் வருகைகள்'],
  farmer: ['Sample farmer', 'ආදර්ශ ගොවියා', 'மாதிரி விவசாயி'],
  reviews: ['Farmer feedback', 'ගොවි ප්‍රතිචාර', 'விவசாயி பின்னூட்டம்'],
  noReviews: ['No reviews for this service yet.', 'මෙම සේවාව සඳහා තවම ඇගයීම් නැත.', 'இந்த சேவைக்கு இன்னும் மதிப்பீடுகள் இல்லை.'],
  noComment: ['Rating only', 'ඇගයීම පමණි', 'மதிப்பீடு மட்டும்'],
  seededComment: ['The sample inspection was helpful and the advice was easy to understand.', 'ආදර්ශ පරීක්ෂණය ප්‍රයෝජනවත් විය. උපදෙස් තේරුම් ගැනීමට පහසු විය.', 'மாதிரி ஆய்வு பயனுள்ளதாக இருந்தது; ஆலோசனை புரிந்துகொள்ள எளிதாக இருந்தது.'],
  awaiting: ['Completed requests awaiting feedback', 'ප්‍රතිචාර බලාපොරොත්තුවෙන් ඇති සම්පූර්ණ සේවා', 'பின்னூட்டம் காத்திருக்கும் முடிந்த சேவைகள்'],
  simulate: ['Simulate farmer feedback', 'ගොවි ප්‍රතිචාර ආදර්ශයක් එක් කරන්න', 'விவசாயி பின்னூட்டத்தை மாதிரியாகச் சேர்க்கவும்'],
  simulateInfo: ['Development test only. This does not create a real rating or let a verified volunteer rate their own service.', 'සංවර්ධන පරීක්ෂණය පමණි. මෙය සැබෑ ඇගයීමක් නොවේ; තහවුරු කළ උපදේශකයාට තම සේවාව ඇගයීමට ඉඩ නොදේ.', 'மேம்பாட்டுச் சோதனை மட்டும். இது உண்மையான மதிப்பீடு அல்ல; சரிபார்க்கப்பட்ட தன்னார்வலர் தனது சேவையை மதிப்பிட அனுமதி இல்லை.'],
  select: ['Select completed request', 'අවසන් සේවාව තෝරන්න', 'முடிந்த கோரிக்கையைத் தேர்ந்தெடுக்கவும்'],
  chooseStars: ['Choose a sample rating', 'ආදර්ශ ඇගයීම තෝරන්න', 'மாதிரி மதிப்பீட்டைத் தேர்ந்தெடுக்கவும்'],
  star: ['Star', 'තරුව', 'நட்சத்திரம்'],
  poor: ['Poor', 'දුර්වල', 'மோசம்'],
  fair: ['Fair', 'සාමාන්‍යයට අඩු', 'பரவாயில்லை'],
  good: ['Good', 'හොඳයි', 'நன்று'],
  veryGood: ['Very good', 'ඉතා හොඳයි', 'மிக நன்று'],
  excellent: ['Excellent', 'විශිෂ්ටයි', 'சிறப்பு'],
  comment: ['Optional sample comment', 'විකල්ප ආදර්ශ අදහස', 'விருப்ப மாதிரி கருத்து'],
  commentPlaceholder: ['Write about the sample experience.', 'ආදර්ශ අත්දැකීම ගැන ලියන්න.', 'மாதிரி அனுபவத்தைப் பற்றி எழுதுங்கள்.'],
  submit: ['Add sample review', 'ආදර්ශ ප්‍රතිචාරය එක් කරන්න', 'மாதிரி மதிப்பீட்டைச் சேர்க்கவும்'],
  saved: ['Sample review added', 'ආදර්ශ ඇගයීම එක් කළා', 'மாதிரி மதிப்பீடு சேர்க்கப்பட்டது'],
  error: ['Could not add feedback. Select an eligible completed request.', 'ප්‍රතිචාරය එක් කළ නොහැක. සුදුසු අවසන් සේවාවක් තෝරන්න.', 'பின்னூட்டத்தைச் சேர்க்க முடியவில்லை. தகுதியான முடிந்த கோரிக்கையைத் தேர்வுசெய்யவும்.'],
  noEligible: ['Complete an online consultation or field visit to test another review.', 'තවත් ප්‍රතිචාරයක් පරීක්ෂා කිරීමට මාර්ගගත උපදේශනයක් හෝ කුඹුරු හමුවක් අවසන් කරන්න.', 'மற்றொரு மதிப்பீட்டைச் சோதிக்க இணைய ஆலோசனை அல்லது வயல் வருகையை முடிக்கவும்.'],
  close: ['Close', 'වසන්න', 'மூடவும்'],
  discard: ['Discard sample feedback draft?', 'ආදර්ශ ප්‍රතිචාර කෙටුම්පත ඉවත් කරන්නද?', 'மாதிரி பின்னூட்ட வரைவைக் கைவிடவா?'],
  cancel: ['Cancel', 'අවලංගු කරන්න', 'ரத்துசெய்'],
  discardYes: ['Discard', 'ඉවත් කරන්න', 'நீக்கவும்'],
} as const;
const STAR_COPY = [T.poor,T.fair,T.good,T.veryGood,T.excellent];

export default function VolunteerFeedbackScreen({ requests, reviews, onSimulateFeedback }: Props) {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const tr = (v: Copy) => v[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C, dark), [C, dark]);
  const [filter, setFilter] = useState<FeedbackKind>('all');
  const [modal, setModal] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [rating, setRating] = useState<StarValue | null>(null);
  const [comment, setComment] = useState('');
  const eligible = eligibleFeedback(requests, reviews);
  const shown = filteredFeedback(requests, reviews, filter);
  const summary = feedbackSummary(shown);
  const canSave = rating !== null && eligible.some(r => r.id === requestId);

  function reset() { setRequestId(null); setRating(null); setComment(''); setModal(false); }
  function close() {
    if (rating !== null || comment.trim()) {
      Alert.alert(tr(T.discard), undefined, [{ text: tr(T.cancel), style: 'cancel' }, { text: tr(T.discardYes), style: 'destructive', onPress: reset }]);
      return;
    }
    reset();
  }
  function submit() {
    if (!requestId || rating === null || !canSave) return;
    if (onSimulateFeedback(requestId, rating, comment)) {
      reset();
      setFilter('all');
      // The updated review list is visible immediately after the modal closes.
    } else Alert.alert(tr(T.error));
  }
  function renderStars(value: number, size = 17, filled = '#C48F2C', empty = C.textSecondary) {
    return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }} accessible accessibilityLabel={value.toFixed(1) + ' / 5'}>
      {STARS.map(star => <Ionicons key={star} name={value >= star ? 'star' : value >= star - 0.5 ? 'star-half' : 'star-outline'} color={value >= star - 0.5 ? filled : empty} size={size}/>)}
    </View>;
  }
  return <View style={{ gap: 13 }}>
    <LinearGradient colors={['#174F36', '#103D2B']} style={s.hero}>
      <View style={s.row}>
        <View style={{ flex: 1, gap: 6 }}><Text style={s.heroTitle}>{tr(T.title)}</Text><Text style={s.heroCaption}>{tr(T.demo)}</Text></View>
        <View style={s.heroIcon}><Ionicons name="star" size={36} color="#F0D18B"/></View>
      </View>
      <View style={s.ratingHero}>
        <View style={{ flex: 1, alignItems: 'flex-start', gap: 6 }}>
          <Text style={s.average}>{summary.average === null ? '—' : summary.average.toFixed(1)} <Text style={s.outOf}>/ 5</Text></Text>
          {renderStars(summary.average ?? 0, 22, '#F0D18B', '#90A69A')}
          <Text style={s.heroCaption}>{tr(T.average)}</Text>
        </View>
        <View style={s.heroDivider}/>
        <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
          <Text style={s.total}>{summary.count}</Text><Text style={s.heroCaption}>{tr(T.ratings)}</Text>
        </View>
      </View>
    </LinearGradient>
    <View style={s.filters}>
      {(['all','chat','visit'] as FeedbackKind[]).map(f => <Pressable key={f} accessibilityRole="tab" accessibilityState={{ selected: filter === f }} onPress={() => setFilter(f)} style={[s.filter, filter === f && { backgroundColor: C.primaryLight }]}>
        <Text style={[s.caption, { color: filter === f ? C.primary : C.textSecondary, fontWeight: '800', textAlign: 'center' }]}>{tr(T[f])}</Text>
      </Pressable>)}
    </View>
    <View style={s.card}>
      <Text style={s.heading}>{tr(T.distribution)}</Text>
      {summary.distribution.map(item => {
        const percent = summary.count ? Math.round(item.count * 100 / summary.count) : 0;
        return <View key={item.stars} style={s.row}>
          <Text style={[s.label, { width: 13 }]}>{item.stars}</Text><Ionicons name="star" color="#C48F2C" size={16}/>
          <View style={s.track}><View style={[s.fill, { width: `${percent}%` as const }]}/></View>
          <Text style={[s.caption, { minWidth: 26, textAlign: 'right' }]}>{item.count}</Text>
        </View>;
      })}
    </View>
    <View style={s.row}><Text style={[s.heading, { flex: 1 }]}>{tr(T.reviews)}</Text><Text style={s.count}>{shown.length}</Text></View>
    {shown.length === 0 && <View style={s.empty}><Ionicons name="chatbox-ellipses-outline" size={38} color={C.textSecondary}/><Text style={s.caption}>{tr(T.noReviews)}</Text></View>}
    {shown.map(review => {
      const r = requests.find(item => item.id === review.requestId);
      if (!r) return null;
      return <View key={review.requestId} style={s.card}>
        <View style={s.row}>
          <View style={s.avatar}><Ionicons name="person-outline" size={22} color={C.primary}/></View>
          <View style={{ flex: 1, gap: 3 }}><Text style={s.label}>{tr(T.farmer)} {r.farmer}</Text><Text style={s.caption}>{tr(T[r.kind])} · {r.id}</Text></View>
          <View style={s.reviewScore}><Ionicons name="star" size={15} color="#C48F2C"/><Text style={s.label}>{review.stars}.0</Text></View>
        </View>
        {renderStars(review.stars)}
        <Text style={s.body}>{review.source === 'seed' ? tr(T.seededComment) : review.comment || tr(T.noComment)}</Text>
        <Text style={s.caption}>{new Date(review.createdAt).toLocaleDateString()} · {tr(T.demo)}</Text>
      </View>;
    })}
    <View style={s.card}>
      <View style={s.row}><View style={s.avatar}><Ionicons name="clipboard-outline" size={22} color={C.primary}/></View><View style={{ flex: 1 }}><Text style={s.label}>{tr(T.awaiting)}</Text></View><Text style={s.count}>{eligible.length}</Text></View>
      <Text style={s.caption}>{tr(eligible.length ? T.simulateInfo : T.noEligible)}</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !eligible.length }} disabled={!eligible.length} onPress={() => { setRequestId(eligible[0]?.id ?? null); setModal(true); }} style={[s.primary, !eligible.length && { opacity: 0.45 }]}>
        <Ionicons name="flask-outline" size={19} color={C.onHeader}/><Text style={s.primaryText}>{tr(T.simulate)}</Text>
      </Pressable>
    </View>
    <View style={s.row}><Ionicons name="information-circle-outline" size={18} color={C.textSecondary}/><Text style={[s.caption, { flex: 1 }]}>{tr(T.notice)}</Text></View>
    <Modal visible={modal} animationType="fade" presentationStyle="fullScreen" onRequestClose={close}>
      <SafeAreaView edges={['top','bottom','left','right']} style={s.screen}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.header}>
            <Pressable accessibilityRole="button" accessibilityLabel={tr(T.close)} onPress={close} style={s.close}><Ionicons name="close-outline" size={27} color={C.text}/></Pressable>
            <Text style={[s.heading, { flex: 1 }]}>{tr(T.simulate)}</Text>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
            <View style={s.card}><Text style={s.body}>{tr(T.simulateInfo)}</Text></View>
            <Text style={s.heading}>{tr(T.select)}</Text>
            {eligible.map(r => <Pressable key={r.id} accessibilityRole="radio" accessibilityState={{ checked: requestId === r.id }} onPress={() => setRequestId(r.id)} style={[s.card, requestId === r.id && { backgroundColor: C.primaryLight, borderColor: C.primary }]}>
              <View style={s.row}><View style={{ flex: 1, gap: 4 }}><Text style={s.label}>{tr(T.farmer)} {r.farmer}</Text><Text style={s.caption}>{tr(T[r.kind])} · {r.id}</Text></View><Ionicons name={requestId === r.id ? 'radio-button-on' : 'radio-button-off'} size={23} color={C.primary}/></View>
            </Pressable>)}
            <View style={s.card}>
              <Text style={s.heading}>{tr(T.chooseStars)}</Text>
              <View style={s.starRow}>{STARS.map(star => <Pressable key={star} accessibilityRole="button" accessibilityLabel={star + ' / 5 · ' + tr(STAR_COPY[star - 1])} accessibilityState={{ selected: rating === star }} onPress={() => setRating(star)} style={s.starButton}>
                <Ionicons name={(rating ?? 0) >= star ? 'star' : 'star-outline'} size={33} color="#C48F2C"/>
              </Pressable>)}</View>
              {rating && <Text style={[s.label, { textAlign: 'center' }]}>{tr(STAR_COPY[rating - 1])}</Text>}
              <Text style={s.label}>{tr(T.comment)}</Text>
              <TextInput value={comment} onChangeText={setComment} maxLength={500} multiline placeholder={tr(T.commentPlaceholder)} placeholderTextColor={C.textSecondary} style={s.input}/>
              <Text style={[s.caption, { textAlign: 'right' }]}>{comment.length}/500</Text>
              <Pressable accessibilityRole="button" disabled={!canSave} accessibilityState={{ disabled: !canSave }} onPress={submit} style={[s.primary, !canSave && { opacity: 0.45 }]}>
                <Ionicons name="checkmark-circle-outline" size={20} color={C.onHeader}/><Text style={s.primaryText}>{tr(T.submit)}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  </View>;
}

const styles = (C: ReturnType<typeof useAppTheme>['colors'], dark: boolean) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  hero: { borderRadius: 24, padding: 18, gap: 19 },
  heroTitle: { color: '#FFFFFF', fontSize: 23, lineHeight: 31, fontWeight: '900' },
  heroCaption: { color: '#DDEBD8', fontSize: 12, lineHeight: 18 },
  heroIcon: { width: 58, height: 58, borderRadius: 18, backgroundColor: '#FFFFFF19', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  ratingHero: { flexDirection: 'row', alignItems: 'center', gap: 17, borderRadius: 16, padding: 13, backgroundColor: '#FFFFFF12' },
  average: { color: '#FFFFFF', fontSize: 36, fontWeight: '900' },
  outOf: { fontSize: 16, fontWeight: '600', color: '#DDEBD8' },
  total: { color: '#FFFFFF', fontSize: 31, fontWeight: '900' },
  heroDivider: { width: 1, alignSelf: 'stretch', backgroundColor: '#FFFFFF35' },
  filters: { flexDirection: 'row', gap: 4, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, padding: 4 },
  filter: { flex: 1, borderRadius: 12, minHeight: 43, justifyContent: 'center', padding: 6 },
  card: { backgroundColor: C.surface, borderRadius: 18, borderWidth: 1, borderColor: C.border, padding: 15, gap: 12 },
  heading: { color: C.text, fontSize: 18, fontWeight: '800', lineHeight: 25 },
  label: { color: C.text, fontSize: 14, lineHeight: 21, fontWeight: '700' },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 18 },
  body: { color: C.text, fontSize: 14, lineHeight: 22 },
  track: { flex: 1, height: 8, backgroundColor: C.border, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: dark ? '#D9B66F' : '#C48F2C', borderRadius: 5 },
  count: { color: C.primary, backgroundColor: C.primaryLight, padding: 8, borderRadius: 10, fontSize: 14, fontWeight: '800' },
  empty: { alignItems: 'center', padding: 25, gap: 10 },
  avatar: { width: 43, height: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: C.primaryLight },
  reviewScore: { padding: 7, borderRadius: 9, backgroundColor: C.background, flexDirection: 'row', alignItems: 'center', gap: 4 },
  primary: { flexDirection: 'row', minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 13, padding: 12, backgroundColor: C.header },
  primaryText: { color: C.onHeader, fontWeight: '800', flexShrink: 1, textAlign: 'center', fontSize: 14, lineHeight: 21 },
  header: { flexDirection: 'row', gap: 9, alignItems: 'center', backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border, padding: 12 },
  close: { width: 44, height: 44, borderRadius: 13, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center' },
  content: { gap: 14, padding: 15, paddingBottom: 25 },
  starRow: { flexDirection: 'row', justifyContent: 'space-around', gap: 2 },
  starButton: { minWidth: 40, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 110, padding: 12, backgroundColor: C.background, borderWidth: 1, borderColor: C.border, borderRadius: 12, fontSize: 15, color: C.text, textAlignVertical: 'top' },
});