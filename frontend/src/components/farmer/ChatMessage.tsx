import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { useTranslation } from '@/context/LanguageContext';
import { colors, radius, spacing } from '@/theme';
import type { ChatMessage as ChatMessageModel } from '@/types';
import { formatTime } from '@/utils/format';

interface ChatMessageProps {
  message: Pick<ChatMessageModel, 'role' | 'text' | 'createdAt' | 'status'>;
  onRetry?: () => void;
}

const AVATAR_SIZE = 34;

export const ChatMessage = memo(function ChatMessage({ message, onRetry }: ChatMessageProps) {
  const { t, language } = useTranslation();
  const isUser = message.role === 'user';
  const failed = message.status === 'failed';

  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowAssistant]}>
      {!isUser ? (
        <View style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no">
          <Ionicons name="leaf" size={18} color={colors.primary} />
        </View>
      ) : null}
      <View style={styles.column}>
        <Pressable
          disabled={!failed || !onRetry}
          onPress={onRetry}
          accessibilityRole={failed ? 'button' : 'text'}
          accessibilityLabel={message.text}
          accessibilityHint={failed ? t('chat.failed') : undefined}
          style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble, failed && styles.failedBubble]}>
          <AppText color={isUser ? colors.surface : colors.text} selectable>
            {message.text}
          </AppText>
        </Pressable>
        <View style={[styles.meta, isUser && styles.metaUser]}>
          {failed ? (
            <>
              <Ionicons name="alert-circle" size={14} color={colors.error} />
              <AppText variant="caption" color={colors.error}>
                {t('chat.failed')}
              </AppText>
            </>
          ) : (
            <AppText variant="caption" color={colors.textSecondary}>
              {formatTime(message.createdAt, language)}
            </AppText>
          )}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.xs },
  rowUser: { justifyContent: 'flex-end', paddingLeft: spacing.xxl },
  rowAssistant: { justifyContent: 'flex-start', paddingRight: spacing.xxl },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  column: { flexShrink: 1, gap: spacing.xs },
  bubble: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderRadius: radius.lg },
  userBubble: { backgroundColor: colors.primary, borderBottomRightRadius: spacing.xs },
  assistantBubble: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopLeftRadius: spacing.xs,
  },
  failedBubble: { opacity: 0.7, borderWidth: 2, borderColor: colors.error },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xs },
  metaUser: { justifyContent: 'flex-end' },
});
