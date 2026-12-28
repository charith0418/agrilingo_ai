import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { FieldError } from '@/components/common/FieldLabel';
import { useTranslation } from '@/context/LanguageContext';
import { colors, layout, radius, spacing, typography } from '@/theme';
import { MAX_CHAT_MESSAGE_LENGTH } from '@/utils/validation';

interface ChatInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
}

export const ChatInput = memo(function ChatInput({ onSend, disabled = false }: ChatInputProps) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const trimmed = text.trim();
  const tooLong = trimmed.length > MAX_CHAT_MESSAGE_LENGTH;
  const canSend = trimmed.length > 0 && !tooLong && !disabled;

  const send = () => {
    if (!canSend) return;
    onSend(trimmed);
    setText('');
  };

  return (
    <View style={styles.wrapper}>
      {tooLong ? <FieldError message={t('validation.messageTooLong', { max: MAX_CHAT_MESSAGE_LENGTH })} /> : null}
      <View style={styles.row}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t('chat.placeholder')}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.primary}
          multiline
          numberOfLines={1}
          maxLength={MAX_CHAT_MESSAGE_LENGTH + 50}
          maxFontSizeMultiplier={1.6}
          accessibilityLabel={t('chat.placeholder')}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, focused && styles.inputFocused]}
          testID="chat-input"
        />
        <Pressable
          onPress={send}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel={t('chat.send')}
          accessibilityState={{ disabled: !canSend }}
          testID="chat-send"
          style={({ pressed }) => [styles.send, !canSend && styles.sendDisabled, pressed && styles.sendPressed]}>
          <Ionicons name="send" size={20} color={colors.surface} />
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
    gap: spacing.xs,
  },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    minHeight: layout.controlHeight,
    maxHeight: 120,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    textAlignVertical: 'top',
    outlineWidth: 0,
  },
  inputFocused: { borderColor: colors.primary, borderWidth: 2 },
  send: {
    width: layout.controlHeight,
    height: layout.controlHeight,
    borderRadius: layout.controlHeight / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.4 },
  sendPressed: { backgroundColor: colors.secondary },
});
