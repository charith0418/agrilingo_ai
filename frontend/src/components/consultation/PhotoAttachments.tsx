import React, { useRef, useState } from 'react';
import { Alert, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useAppTheme } from '@/context/ThemeContext';
import { useConsultationCopy } from './consultationCopy';

type Props = {
  value: string[];
  onChange: (photos: string[]) => void;
  disabled?: boolean;
  compact?: boolean;
};
const MAX_PHOTOS = 6;

export default function PhotoAttachments({ value, onChange, disabled = false, compact = false }: Props) {
  const { colors: C } = useAppTheme();
  const tr = useConsultationCopy();
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const lock = useRef(false);

  async function pick(camera: boolean) {
    if (lock.current || disabled || value.length >= MAX_PHOTOS) return;
    lock.current = true;
    setBusy(true);
    try {
      if (camera && Platform.OS !== 'web') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(tr(['Camera permission required', 'කැමරා අවසරය අවශ්‍යයි', 'கேமரா அனுமதி தேவை']));
          return;
        }
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: true,
            selectionLimit: MAX_PHOTOS - value.length,
          });
      if (!result.canceled) {
        const next = [...new Set([...value, ...result.assets.map(asset => asset.uri)])].slice(0, MAX_PHOTOS);
        onChange(next);
      }
    } catch {
      Alert.alert(tr(['Could not open photos', 'ඡායාරූප විවෘත කළ නොහැක', 'படங்களைத் திறக்க முடியவில்லை']));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  const blocked = disabled || busy || value.length >= MAX_PHOTOS;
  return (
    <View style={{ gap: 10 }}>
      {!compact && <Text style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>
        {tr(['Add paddy photos (optional)', 'වී ඡායාරූප එක් කරන්න (විකල්ප)', 'நெல் படங்களைச் சேர்க்கவும் (விருப்பம்)'])}
      </Text>}
      <Text style={{ color: C.textSecondary, fontSize: 12, lineHeight: 18 }}>
        {tr(['Show the affected leaf, whole plant or field. Up to 6 photos.', 'රෝගී පත්‍රය, මුළු පැළය හෝ කුඹුර පෙන්වන්න. ඡායාරූප 6ක් දක්වා.', 'பாதித்த இலை, முழுப் பயிர் அல்லது வயலைக் காட்டுங்கள். 6 படங்கள் வரை.'])}
        {'  '}{value.length}/{MAX_PHOTOS}
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {([true, false] as const).map(camera => (
          <Pressable key={String(camera)} accessibilityRole="button" disabled={blocked}
            accessibilityState={{ disabled: blocked }}
            onPress={() => void pick(camera)}
            style={[s.action, { backgroundColor: C.primaryLight, opacity: blocked ? 0.5 : 1 }]}>
            <Ionicons name={camera ? 'camera-outline' : 'images-outline'} size={21} color={C.primary} />
            <Text style={{ color: C.primary, fontWeight: '700', flexShrink: 1 }}>
              {camera ? tr(['Camera', 'කැමරාව', 'கேமரா']) : tr(['Gallery', 'ඡායාරූප', 'படத்தொகுப்பு'])}
            </Text>
          </Pressable>
        ))}
      </View>
      {!!value.length && <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {value.map(uri => (
          <View key={uri} style={{ marginRight: 10, position: 'relative' }}>
            <Pressable accessibilityRole="button" accessibilityLabel={tr(['Preview photo', 'ඡායාරූපය බලන්න', 'படத்தைப் பார்க்க'])} onPress={() => setPreview(uri)}>
              <Image source={{ uri }} style={s.thumbnail} />
            </Pressable>
            <Pressable disabled={busy || disabled} accessibilityRole="button" accessibilityLabel={tr(['Remove photo', 'ඡායාරූපය ඉවත් කරන්න', 'படத்தை அகற்று'])}
              onPress={() => onChange(value.filter(v => v !== uri))} style={s.remove}>
              <Ionicons name="close" size={16} color="#fff" />
            </Pressable>
          </View>
        ))}
      </ScrollView>}
      <Modal visible={preview !== null} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <View style={s.modal}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr(['Close photo', 'ඡායාරූපය වසන්න', 'படத்தை மூடு'])}
            onPress={() => setPreview(null)} style={s.close}>
            <Ionicons name="close-circle" size={34} color="#fff" />
          </Pressable>
          {preview && <Image source={{ uri: preview }} resizeMode="contain" style={{ flex: 1, width: '100%' }} />}
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 46, gap: 8, padding: 8, borderRadius: 12 },
  thumbnail: { width: 82, height: 82, borderRadius: 12, backgroundColor: '#808080' },
  remove: { position: 'absolute', top: 3, right: 3, backgroundColor: '#18221C', borderRadius: 14, padding: 5 },
  modal: { flex: 1, backgroundColor: '#101714', padding: 15, paddingTop: 48 },
  close: { alignSelf: 'flex-end', padding: 10 },
});
