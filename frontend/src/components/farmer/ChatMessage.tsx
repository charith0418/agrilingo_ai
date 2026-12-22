import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { images } from '@/constants/images';
import { useTranslation } from '@/context/LanguageContext';
import { colors, radius, spacing } from '@/theme';
import type { ChatMessage as ChatMessageModel } from '@/types';
import { formatTime } from '@/utils/format';

interface ChatMessageProps {
  message: Pick<ChatMessageModel, 'role' | 'text' | 'createdAt' | 'status'>;
  onRetry?: () => void;
}

const AVATAR_SIZE = 36;
const BULLET = '•';

function AssistantText({ text }: { text: string }) {
  return (
    <View style={styles.lines}>
      {text.split('\n').map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return null;
        if (!trimmed.startsWith(BULLET)) {
          return (
            <AppText key={index} selectable>
              {trimmed}
            </AppText>
          );
        }
        return (
          <View key={index} style={styles.bulletRow}>
            <Ionicons name="checkbox" size={18} color={colors.success} style={styles.bulletIcon} />
            <AppText selectable style={styles.bulletText}>
              {trimmed.slice(BULLET.length).trim()}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

export const ChatMessage = memo(function ChatMessage({ message, onRetry }: ChatMessageProps) {
  const { t, language } = useTranslation();
  const isUser = message.role === 'user';
  const failed = message.status === 'failed';

  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowAssistant]}>
      {!isUser ? (
        <Image source={images.robotAvatar} style={styles.avatar} contentFit="cover" accessible={false} />
      ) : null}
      <Pressable
        disabled={!failed || !onRetry}
        onPress={onRetry}
        accessibilityRole={failed ? 'button' : 'text'}
        accessibilityLabel={message.text}
        accessibilityHint={failed ? t('chat.failed') : undefined}
        style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble, failed && styles.failedBubble]}>
        {isUser ? <AppText selectable>{message.text}</AppText> : <AssistantText text={message.text} />}
        <View style={styles.meta}>
          {failed ? <Ionicons name="alert-circle" size={14} color={colors.error} /> : null}
          <AppText variant="caption" color={failed ? colors.error : colors.textSecondary}>
            {failed ? t('chat.failed') : formatTime(message.createdAt, language)}
          </AppText>
        </View>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.sm },
  rowUser: { justifyContent: 'flex-end', paddingLeft: spacing.xxl + spacing.lg },
  rowAssistant: { justifyContent: 'flex-start', paddingRight: spacing.xl },
  avatar: { width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2 },
  bubble: { flexShrink: 1, padding: spacing.md, borderRadius: radius.lg, gap: spacing.xs },
  userBubble: { backgroundColor: colors.userBubble, borderBottomRightRadius: spacing.xs },
  assistantBubble: { backgroundColor: colors.assistantBubble, borderTopLeftRadius: spacing.xs },
  failedBubble: { borderWidth: 2, borderColor: colors.error },
  lines: { gap: spacing.sm },
  bulletRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  bulletIcon: { marginTop: 3 },
  bulletText: { flexShrink: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xs },
});
