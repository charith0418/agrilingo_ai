import { useCallback, useMemo, useRef } from 'react';
import { Alert, FlatList, Platform, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/common/AppHeader';
import { AppScreen } from '@/components/common/AppScreen';
import { AppText } from '@/components/common/AppText';
import { StatusMessage } from '@/components/common/StatusMessage';
import { ChatInput } from '@/components/farmer/ChatInput';
import { ChatMessage } from '@/components/farmer/ChatMessage';
import { SuggestionChips } from '@/components/farmer/SuggestionChips';
import { useTranslation } from '@/context/LanguageContext';
import { useChat } from '@/hooks/useChat';
import { isOfflineError } from '@/services/apiError';
import { colors, layout, spacing } from '@/theme';
import type { ChatMessage as ChatMessageModel } from '@/types';

const WELCOME_ID = 'welcome';

export default function ChatScreen() {
  const { t, tApiError } = useTranslation();
  const chat = useChat();
  const listRef = useRef<FlatList<ChatMessageModel>>(null);

  const welcome = useMemo<ChatMessageModel>(
    () => ({
      id: WELCOME_ID,
      role: 'assistant',
      text: t('chat.welcome'),
      language: 'en',
      createdAt: chat.messages[0]?.createdAt ?? new Date().toISOString(),
      status: 'sent',
    }),
    [t, chat.messages],
  );

  const data = useMemo(() => [welcome, ...chat.messages], [welcome, chat.messages]);

  const confirmClear = () => {
    const clearConversation = () => {
      chat.clear().catch(() => undefined);
    };
    if (Platform.OS === 'web') {
      if (window.confirm(`${t('chat.clearConfirmTitle')}\n${t('chat.clearConfirmMessage')}`)) clearConversation();
      return;
    }
    Alert.alert(t('chat.clearConfirmTitle'), t('chat.clearConfirmMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('chat.clear'), style: 'destructive', onPress: clearConversation },
    ]);
  };

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  }, []);

  const { retry } = chat;
  const renderItem = useCallback(
    ({ item }: { item: ChatMessageModel }) => (
      <ChatMessage message={item} onRetry={item.status === 'failed' ? () => retry(item.id) : undefined} />
    ),
    [retry],
  );

  const header = (
    <AppHeader
      title={t('chat.title')}
      action={{
        icon: 'trash-outline',
        onPress: confirmClear,
        accessibilityLabel: t('chat.clear'),
        disabled: chat.messages.length === 0 || chat.isSending,
      }}
    />
  );

  if (chat.isLoading) {
    return (
      <AppScreen scroll={false} header={header}>
        <StatusMessage type="loading" />
      </AppScreen>
    );
  }

  if (chat.loadError) {
    return (
      <AppScreen scroll={false} header={header}>
        <StatusMessage
          type={isOfflineError(chat.loadError) ? 'offline' : 'error'}
          message={`${t('chat.loadError')}. ${tApiError(chat.loadError)}`}
          onRetry={chat.reload}
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen
      scroll={false}
      keyboard
      header={header}
      footer={
        <View>
          {chat.sendError ? (
            <View style={styles.statusWrap}>
              <StatusMessage
                inline
                type={isOfflineError(chat.sendError) ? 'offline' : 'error'}
                message={`${t('chat.sendError')}: ${tApiError(chat.sendError)}`}
                onDismiss={chat.dismissSendError}
              />
            </View>
          ) : null}
          <SuggestionChips onSelect={chat.send} disabled={chat.isSending} />
          <ChatInput onSend={chat.send} disabled={chat.isSending} />
        </View>
      }>
      <FlatList
        ref={listRef}
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        onContentSizeChange={scrollToEnd}
        ListHeaderComponent={
          <AppText variant="caption" color={colors.textSecondary} align="center" style={styles.disclaimer}>
            {t('chat.disclaimer')}
          </AppText>
        }
        ListFooterComponent={
          chat.isSending ? (
            <View style={styles.typing}>
              <StatusMessage inline type="loading" message={t('chat.thinking')} />
            </View>
          ) : undefined
        }
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.md },
  disclaimer: { marginBottom: spacing.sm },
  typing: { paddingLeft: spacing.xxl + spacing.sm, paddingVertical: spacing.sm },
  statusWrap: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.sm },
});
