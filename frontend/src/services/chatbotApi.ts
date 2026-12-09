import { API_ENDPOINTS, appConfig } from '@/constants/config';
import type { ChatMessage, SendMessageRequest, SendMessageResponse } from '@/types';
import { createId, simulateNetwork } from '@/utils/async';
import { getMockReply } from '@/utils/chatMatcher';
import { arrayOf, isChatMessage } from '@/utils/guards';
import { readJSON, removeItem, StorageKeys, writeJSON } from '@/utils/storage';
import { MAX_CHAT_MESSAGE_LENGTH } from '@/utils/validation';

import { ApiError } from './apiError';
import { httpRequest } from './httpClient';

export interface ChatbotService {
  sendMessage(request: SendMessageRequest): Promise<SendMessageResponse>;
  getConversationHistory(farmerId: string): Promise<ChatMessage[]>;
  clearConversation(farmerId: string): Promise<void>;
}

const isMessageList = arrayOf(isChatMessage);
const MAX_STORED_MESSAGES = 200;

async function readConversation(farmerId: string): Promise<ChatMessage[]> {
  return (await readJSON(StorageKeys.chat(farmerId), isMessageList)) ?? [];
}

async function appendToConversation(farmerId: string, messages: ChatMessage[]): Promise<void> {
  const current = await readConversation(farmerId);
  await writeJSON(StorageKeys.chat(farmerId), [...current, ...messages].slice(-MAX_STORED_MESSAGES));
}

function validateMessage(message: string): string {
  const text = message.trim();
  if (!text || text.length > MAX_CHAT_MESSAGE_LENGTH) throw new ApiError('validation');
  return text;
}

export class MockChatbotService implements ChatbotService {
  async sendMessage({ farmerId, message, language }: SendMessageRequest): Promise<SendMessageResponse> {
    const text = validateMessage(message);
    await simulateNetwork(1.3);

    const now = Date.now();
    const userMessage: ChatMessage = {
      id: createId('msg'),
      role: 'user',
      text,
      language,
      createdAt: new Date(now).toISOString(),
      status: 'sent',
    };
    const reply: ChatMessage = {
      id: createId('msg'),
      role: 'assistant',
      text: getMockReply(text, language),
      language,
      createdAt: new Date(now + 1).toISOString(),
      status: 'sent',
    };
    await appendToConversation(farmerId, [userMessage, reply]);
    return { userMessage, reply };
  }

  async getConversationHistory(farmerId: string): Promise<ChatMessage[]> {
    await simulateNetwork(0.4);
    return readConversation(farmerId);
  }

  async clearConversation(farmerId: string): Promise<void> {
    await removeItem(StorageKeys.chat(farmerId));
  }
}

export class ApiChatbotService implements ChatbotService {
  async sendMessage(request: SendMessageRequest): Promise<SendMessageResponse> {
    const response = await httpRequest<SendMessageResponse>(API_ENDPOINTS.chatMessages, {
      method: 'POST',
      body: { ...request, message: validateMessage(request.message) },
    });
    await appendToConversation(request.farmerId, [response.userMessage, response.reply]);
    return response;
  }

  async getConversationHistory(farmerId: string): Promise<ChatMessage[]> {
    try {
      const messages = await httpRequest<ChatMessage[]>(API_ENDPOINTS.chatConversation(farmerId));
      await writeJSON(StorageKeys.chat(farmerId), messages.slice(-MAX_STORED_MESSAGES));
      return messages;
    } catch (error) {
      const cached = await readConversation(farmerId);
      if (cached.length > 0) return cached;
      throw error;
    }
  }

  async clearConversation(farmerId: string): Promise<void> {
    await httpRequest<void>(API_ENDPOINTS.chatConversation(farmerId), { method: 'DELETE' });
    await removeItem(StorageKeys.chat(farmerId));
  }
}

export const chatbotApi: ChatbotService = appConfig.useMockApi
  ? new MockChatbotService()
  : new ApiChatbotService();
