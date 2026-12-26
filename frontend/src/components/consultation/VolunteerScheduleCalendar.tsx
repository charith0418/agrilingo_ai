import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useAppTheme } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import {
  addCalendarDays, bookedVisit, formatVisitDate, slotKey, VISIT_SLOTS,
  type VolunteerWorkspaceState, type VisitSlot,
} from '@/services/volunteerVisitDemo';

type Copy = readonly [string, string, string];
type Icon = keyof typeof Ionicons.glyphMap;
type Props = {
  workspace: VolunteerWorkspaceState;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onToggleSlot: (date: string, slot: VisitSlot) => void;
  chatAvailable: boolean;
  onChatAvailability: (value: boolean) => void;
  onPending: () => void;
};

const T = {
  title: ['Manage your time', 'ඔබේ කාලය කළමනාකරණය', 'உங்கள் நேரத்தை நிர்வகிக்கவும்'],
  subtitle: ['Choose visiting hours and review appointments.', 'හමුවීම් සඳහා වේලාවන් තෝරා සැලසුම් බලන්න.', 'வருகை நேரங்களைத் தேர்ந்தெடுத்து சந்திப்புகளைப் பார்க்கவும்.'],
  demo: ['14-day practice calendar · Sri Lanka time', 'දින 14ක ආදර්ශ කාලසටහන · ශ්‍රී ලංකා වේලාව', '14 நாள் மாதிரி அட்டவணை · இலங்கை நேரம்'],
  chat: ['Available for online consultations', 'මාර්ගගත උපදේශන සඳහා සූදානම්', 'இணைய ஆலோசனைகளுக்கு தயார்'],
  chatHelp: ['Independent of field visiting hours.', 'කුඹුරු හමුවීම් වේලාවෙන් ස්වාධීනයි.', 'வயல் வருகை நேரத்திலிருந்து தனியானது.'],
  date: ['Select a date', 'දිනයක් තෝරන්න', 'தேதியைத் தேர்ந்தெடுக்கவும்'],
  previous: ['Previous week', 'පෙර සතිය', 'முந்தைய வாரம்'],
  next: ['Next week', 'ඊළඟ සතිය', 'அடுத்த வாரம்'],
  today: ['Today', 'අද', 'இன்று'],
  visiting: ['Visiting time slots', 'කුඹුරු හමුවීම් වේලාවන්', 'வயல் வருகை நேரங்கள்'],
  open: ['Available', 'ලබා ගත හැක', 'கிடைக்கும்'],
  closed: ['Blocked', 'වෙන් කර ඇත', 'தடுக்கப்பட்டது'],
  booked: ['Booked', 'හමුවීමක් ඇත', 'முன்பதிவு செய்யப்பட்டது'],
  pending: ['Pending request', 'පොරොත්තු ඉල්ලීම', 'நிலுவை கோரிக்கை'],
  completed: ['Completed visit', 'අවසන් හමුව', 'முடிந்த வருகை'],
  farmer: ['Sample farmer', 'ආදර්ශ ගොවියා', 'மாதிரி விவசாயி'],
  pendingOpen: ['Review pending requests', 'පොරොත්තු ඉල්ලීම් බලන්න', 'நிலுவை கோரிக்கைகளைப் பார்க்கவும்'],
  rule: ['Booked times cannot be blocked. Changes apply to this preview only.', 'වෙන් කළ හමුවීම් වේලාවන් අවහිර කළ නොහැක. වෙනස්කම් මෙම ආදර්ශයට පමණි.', 'முன்பதிவு நேரங்களைத் தடுக்க முடியாது. மாற்றங்கள் இந்த மாதிரிக்கு மட்டும்.'],
  scheduled: ['Appointments on this date', 'මෙම දිනයේ හමුවීම්', 'இந்தத் தேதியின் சந்திப்புகள்'],
} as const;

const DAYS: Record<string, readonly string[]> = {
  en: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
  si: ['ඉරි','සඳු','අඟ','බදා','බ්‍රහ','සිකු','සෙන'],
  ta: ['ஞா','தி','செ','பு','வி','வெ','ச'],
};
const SLOTS: VisitSlot[] = [0,1,2];

export default function VolunteerScheduleCalendar({ workspace, selectedDate, onSelectDate, onToggleSlot, chatAvailable, onChatAvailability, onPending }: Props) {
  const { colors: C, dark } = useAppTheme();
  const { language } = useTranslation();
  const tr = (v: Copy) => v[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
  const s = useMemo(() => styles(C, dark), [C, dark]);
  const { calendar, requests } = workspace;
  const [week, setWeek] = useState(() => Array.from({ length: 7 }, (_, i) => addCalendarDays(calendar.baseDate, i)).includes(selectedDate) ? 0 : 1);
  const days = Array.from({ length: 7 }, (_, i) => addCalendarDays(calendar.baseDate, week * 7 + i));
  const pending = requests.filter(r => r.kind === 'visit' && r.status === 'new' && calendar.appointments[r.id]?.date === selectedDate);
  const weekLabel = formatVisitDate(days[0], language, true) + ' – ' + formatVisitDate(days[6], language, true);
  const statusStyle = (status: 'open' | 'closed' | 'booked') => status === 'open'
    ? { backgroundColor: C.primaryLight, color: C.primary }
    : status === 'booked'
      ? { backgroundColor: dark ? '#46391F' : '#FAEDD1', color: dark ? '#F6D58B' : '#805710' }
      : { backgroundColor: C.background, color: C.textSecondary };
  function changeWeek(next: number) {
    if (next < 0 || next > 1) return;
    setWeek(next); onSelectDate(addCalendarDays(calendar.baseDate, next * 7));
  }
  function arrow(icon: Icon, copy: Copy, press: () => void, disabled: boolean) {
    return <Pressable accessibilityRole="button" accessibilityLabel={tr(copy)} accessibilityState={{ disabled }} disabled={disabled} onPress={press} style={[s.arrow, disabled && { opacity: 0.35 }]}>
      <Ionicons name={icon} size={23} color={C.primary}/>
    </Pressable>;
  }
  return <View style={{ gap: 13 }}>
    <LinearGradient colors={['#174F36','#103D2B']} style={s.hero}>
      <View style={{ flex: 1, gap: 7 }}><Text style={s.title}>{tr(T.title)}</Text><Text style={s.heroBody}>{tr(T.subtitle)}</Text><Text style={s.heroBody}>{tr(T.demo)}</Text></View>
      <Ionicons name="calendar-outline" size={45} color="#C8E7B4"/>
    </LinearGradient>
    <View style={s.card}>
      <View style={s.row}>
        <View style={s.icon}><Ionicons name="chatbubbles-outline" size={22} color={C.primary}/></View>
        <View style={{ flex: 1, gap: 3 }}><Text style={s.label}>{tr(T.chat)}</Text><Text style={s.caption}>{tr(T.chatHelp)}</Text></View>
        <Switch accessibilityLabel={tr(T.chat)} value={chatAvailable} onValueChange={onChatAvailability}/>
      </View>
    </View>
    <View style={s.card}>
      <Text style={s.heading}>{tr(T.date)}</Text>
      <View style={s.row}>
        {arrow('chevron-back', T.previous, () => changeWeek(week - 1), week === 0)}
        <Text style={[s.label, { flex: 1, textAlign: 'center' }]}>{weekLabel}</Text>
        {arrow('chevron-forward', T.next, () => changeWeek(week + 1), week === 1)}
      </View>
      <View style={s.week}>
        {days.map(date => {
          const selected = selectedDate === date;
          const hasBooking = requests.some(r => r.kind === 'visit' && r.status === 'accepted' && calendar.appointments[r.id]?.date === date);
          const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
          return <Pressable key={date} accessibilityRole="button" accessibilityLabel={formatVisitDate(date, language)}
            accessibilityState={{ selected }} onPress={() => onSelectDate(date)} style={[s.day, selected && s.selectedDay]}>
            <Text style={[s.dayName, selected && { color: '#E6F1DF' }]}>{(DAYS[language] ?? DAYS.en)[weekday]}</Text>
            <Text style={[s.dayNumber, selected && { color: '#FFFFFF' }]}>{Number(date.slice(-2))}</Text>
            <View style={[s.dot, { backgroundColor: hasBooking ? (selected ? '#F0D18B' : C.primary) : 'transparent' }]}/>
          </Pressable>;
        })}
      </View>
      <View style={s.row}><Ionicons name="calendar-outline" color={C.primary} size={19}/><Text style={[s.label, { flex: 1 }]}>{formatVisitDate(selectedDate, language)}{selectedDate === calendar.baseDate ? ' · ' + tr(T.today) : ''}</Text></View>
    </View>
    <View style={s.card}>
      <Text style={s.heading}>{tr(T.visiting)}</Text>
      {SLOTS.map(slot => {
        const booking = bookedVisit(workspace, selectedDate, slot);
        const isClosed = calendar.closed.includes(slotKey(selectedDate, slot));
        const state = booking ? 'booked' : isClosed ? 'closed' : 'open';
        const palette = statusStyle(state);
        const awaiting = pending.filter(r => calendar.appointments[r.id]?.slot === slot);
        return <View key={slot} style={[s.slot, { backgroundColor: palette.backgroundColor }]}>
          <View style={s.row}>
            <Ionicons name={state === 'booked' ? 'lock-closed-outline' : 'time-outline'} size={21} color={palette.color}/>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={s.label}>{VISIT_SLOTS[slot]}</Text>
              <Text style={[s.caption, { color: palette.color, fontWeight: '800' }]}>{tr(booking?.status === 'completed' ? T.completed : T[state])}</Text>
              {booking && <Text style={s.caption}>{tr(T.farmer)} {booking.farmer}</Text>}
              {awaiting.length > 0 && <Text style={s.caption}>{tr(T.pending)} · {awaiting.length}</Text>}
            </View>
            <Switch accessibilityLabel={VISIT_SLOTS[slot] + ' ' + tr(T[state])}
              value={state !== 'closed'} disabled={!!booking}
              onValueChange={() => onToggleSlot(selectedDate, slot)}/>
          </View>
        </View>;
      })}
      <Text style={s.caption}>{tr(T.rule)}</Text>
      {pending.length > 0 && <Pressable accessibilityRole="button" onPress={onPending} style={s.primary}><Ionicons name="calendar-outline" size={19} color={C.onHeader}/><Text style={s.primaryText}>{tr(T.pendingOpen)}</Text></Pressable>}
    </View>
    <Text style={s.heading}>{tr(T.scheduled)}</Text>
  </View>;
}

const styles = (C: ReturnType<typeof useAppTheme>['colors'], _dark: boolean) => StyleSheet.create({
  hero: { borderRadius: 23, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { color: '#FFFFFF', fontSize: 25, lineHeight: 33, fontWeight: '900' },
  heroBody: { color: '#DDEBD8', fontSize: 12, lineHeight: 19 },
  card: { padding: 13, borderRadius: 18, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heading: { color: C.text, fontSize: 18, lineHeight: 25, fontWeight: '800' },
  label: { color: C.text, fontSize: 14, lineHeight: 21, fontWeight: '700' },
  caption: { color: C.textSecondary, fontSize: 12, lineHeight: 18 },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.primaryLight },
  arrow: { width: 38, height: 42, borderRadius: 12, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', gap: 3 },
  day: { flex: 1, minHeight: 76, paddingVertical: 8, paddingHorizontal: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: C.background },
  selectedDay: { backgroundColor: '#174F36' },
  dayName: { color: C.textSecondary, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  dayNumber: { color: C.text, fontSize: 17, fontWeight: '800' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  slot: { borderRadius: 13, padding: 11 },
  primary: { minHeight: 46, padding: 10, borderRadius: 13, backgroundColor: C.header, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  primaryText: { color: C.onHeader, fontSize: 13, fontWeight: '800', textAlign: 'center', flexShrink: 1 },
});