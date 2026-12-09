import { useCallback, useEffect, useRef, useState } from 'react';

import { useTranslation } from '@/context/LanguageContext';
import { useSignedInUser } from '@/context/SessionContext';
import { chatbotApi } from '@/services/chatbotApi';
import type { ChatMessage } from '@/types';
import { createId } from '@/utils/async';

export function useChat() {
  const user = useSignedInUser();
  const { language } = useTranslation();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>();
  const [sendError, setSendError] = useState<unknown>();
  const [isSending, setIsSending] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const [loadToken, setLoadToken] = useState(0);

  useEffect(() => {
    let active = true;
    chatbotApi
      .getConversationHistory(user.id)
      .then((history) => {
        if (active) setMessages(history);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id, loadToken]);

  const reload = useCallback(() => {
    setIsLoading(true);
    setLoadError(undefined);
    setLoadToken((n) => n + 1);
  }, []);

  const deliver = useCallback(
    async (text: string, pendingId: string) => {
      setIsSending(true);
      setSendError(undefined);
      try {
        const { userMessage, reply } = await chatbotApi.sendMessage({ farmerId: user.id, message: text, language });
        if (!mounted.current) return;
        setMessages((current) => [...current.filter((m) => m.id !== pendingId), userMessage, reply]);
      } catch (error) {
        if (!mounted.current) return;
        setSendError(error);
        setMessages((current) => current.map((m) => (m.id === pendingId ? { ...m, status: 'failed' } : m)));
      } finally {
        if (mounted.current) setIsSending(false);
      }
    },
    [user.id, language],
  );

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isSending) return;
      const pending: ChatMessage = {
        id: createId('pending'),
        role: 'user',
        text: trimmed,
        language,
        createdAt: new Date().toISOString(),
        status: 'sending',
      };
      setMessages((current) => [...current, pending]);
      deliver(trimmed, pending.id);
    },
    [deliver, isSending, language],
  );

  const retry = useCallback(
    (messageId: string) => {
      if (isSending) return;
      const failed = messages.find((m) => m.id === messageId && m.status === 'failed');
      if (!failed) return;
      setMessages((current) => current.map((m) => (m.id === messageId ? { ...m, status: 'sending' } : m)));
      deliver(failed.text, messageId);
    },
    [deliver, isSending, messages],
  );

  const clear = useCallback(async () => {
    await chatbotApi.clearConversation(user.id);
    if (mounted.current) {
      setMessages([]);
      setSendError(undefined);
    }
  }, [user.id]);

  return {
    messages,
    isLoading,
    loadError,
    sendError,
    isSending,
    send,
    retry,
    clear,
    reload,
    dismissSendError: () => setSendError(undefined),
  };
}
