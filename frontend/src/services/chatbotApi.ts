import { appConfig } from '@/constants/config';

import type {
  ChatMessage,
  SendMessageRequest,
  SendMessageResponse,
} from '@/types';

import type {
  ChatKnowledgeSource,
  ChatSuggestedAction,
} from '@/types/chat';

import {
  createId,
  simulateNetwork,
} from '@/utils/async';

import { getMockReply } from '@/utils/chatMatcher';

import {
  arrayOf,
  isChatMessage,
  isRecord,
} from '@/utils/guards';

import {
  readJSON,
  removeItem,
  StorageKeys,
  writeJSON,
} from '@/utils/storage';

import { MAX_CHAT_MESSAGE_LENGTH } from '@/utils/validation';

import { ApiError } from './apiError';

export interface ChatbotService {
  sendMessage(
    request: SendMessageRequest,
  ): Promise<SendMessageResponse>;

  getConversationHistory(
    farmerId: string,
  ): Promise<ChatMessage[]>;

  clearConversation(
    farmerId: string,
  ): Promise<void>;
}

const isMessageList = arrayOf(isChatMessage);

const MAX_STORED_MESSAGES = 200;
const MAX_HISTORY_MESSAGES = 4;
const MAX_HISTORY_LENGTH = 600;
const CHATBOT_TIMEOUT = 210000;

const CHATBOT_ENDPOINT = '/api/chatbot/chat';

function liveStorageKey(farmerId: string): string {
  return `${StorageKeys.chat(farmerId)}:live-ai`;
}

function validateMessage(message: string): string {
  const text = message.trim();

  const maxLength = Math.min(
    MAX_CHAT_MESSAGE_LENGTH,
    2000,
  );

  if (!text || text.length > maxLength) {
    throw new ApiError('validation');
  }

  return text;
}

function getBaseUrl(): string {
  const baseUrl = appConfig.detectionApiBaseUrl
    .trim()
    .replace(/\/+$/, '');

  if (!/^https?:\/\/[^\s/]+$/.test(baseUrl)) {
    throw new ApiError(
      'unknown',
      'Invalid chatbot server configuration',
    );
  }

  return baseUrl;
}

async function readConversation(
  key: string,
): Promise<ChatMessage[]> {
  return (
    await readJSON(key, isMessageList)
  ) ?? [];
}

async function appendToConversation(
  key: string,
  messages: ChatMessage[],
): Promise<void> {
  const current = await readConversation(key);

  await writeJSON(
    key,
    [...current, ...messages].slice(
      -MAX_STORED_MESSAGES,
    ),
  );
}

function buildHistory(messages: ChatMessage[]) {
  return messages
    .filter(
      item =>
        item.status === 'sent' &&
        item.text.trim().length > 0,
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map(item => ({
      role: item.role,
      content: Array.from(item.text.trim())
        .slice(0, MAX_HISTORY_LENGTH)
        .join(''),
    }));
}

function parseSources(
  value: unknown,
): ChatKnowledgeSource[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const sources: ChatKnowledgeSource[] = [];

  for (const item of value) {
    if (
      isRecord(item) &&
      typeof item.publisher === 'string' &&
      typeof item.url === 'string' &&
      /^https?:\/\//i.test(item.url)
    ) {
      sources.push({
        publisher: item.publisher,
        url: item.url,
      });
    }
  }

  return sources;
}

function parseAction(
  value: unknown,
): ChatSuggestedAction | null {
  if (
    value === 'disease_detection' ||
    value === 'fertilizer_calculator' ||
    value === 'volunteer_consultation'
  ) {
    return value;
  }

  return null;
}

function createUserMessage(
  request: SendMessageRequest,
  text: string,
  now: number,
): ChatMessage {
  return {
    id: createId('msg'),
    role: 'user',
    text,
    language: request.language,
    createdAt: new Date(now).toISOString(),
    status: 'sent',
  };
}

export class MockChatbotService
  implements ChatbotService {

  async sendMessage(
    request: SendMessageRequest,
  ): Promise<SendMessageResponse> {
    const text = validateMessage(request.message);

    await simulateNetwork(1.3);

    const now = Date.now();

    const userMessage = createUserMessage(
      request,
      text,
      now,
    );

    const reply: ChatMessage = {
      id: createId('msg'),
      role: 'assistant',
      text: getMockReply(
        text,
        request.language,
      ),
      language: request.language,
      createdAt: new Date(now + 1).toISOString(),
      status: 'sent',
      source: 'mock',
    };

    await appendToConversation(
      StorageKeys.chat(request.farmerId),
      [userMessage, reply],
    );

    return { userMessage, reply };
  }

  async getConversationHistory(
    farmerId: string,
  ): Promise<ChatMessage[]> {
    return readConversation(
      StorageKeys.chat(farmerId),
    );
  }

  async clearConversation(
    farmerId: string,
  ): Promise<void> {
    await removeItem(
      StorageKeys.chat(farmerId),
    );
  }
}

export class ApiChatbotService
  implements ChatbotService {

  async sendMessage(
    request: SendMessageRequest,
  ): Promise<SendMessageResponse> {
    const text = validateMessage(request.message);
    const key = liveStorageKey(request.farmerId);

    const previousMessages =
      await readConversation(key);

    const url =
      getBaseUrl() + CHATBOT_ENDPOINT;

    const controller = new AbortController();

    const timer = setTimeout(
      () => controller.abort(),
      CHATBOT_TIMEOUT,
    );

    let data: unknown;

    try {
      if (__DEV__) {
        console.log(
          '[Chatbot] Request:',
          url,
        );
      }

      const response = await fetch(url, {
        method: 'POST',

        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },

        body: JSON.stringify({
          message: text,
          language: request.language,
          history: buildHistory(previousMessages),
        }),

        signal: controller.signal,
      });

      if (__DEV__) {
        console.log(
          '[Chatbot] HTTP:',
          response.status,
        );
      }

      if (!response.ok) {
        if (response.status === 404) {
          throw new ApiError('notFound');
        }

        if (
          response.status === 400 ||
          response.status === 422
        ) {
          throw new ApiError('validation');
        }

        if (response.status >= 500) {
          throw new ApiError('server');
        }

        throw new ApiError('unknown');
      }

      data = await response.json();

    } catch (error) {
      if (controller.signal.aborted) {
        throw new ApiError(
          'unknown',
          'AI response timed out',
        );
      }

      if (error instanceof TypeError) {
        throw new ApiError(
          'network',
          error.message,
        );
      }

      throw error;

    } finally {
      clearTimeout(timer);
    }

    if (
      !isRecord(data) ||
      data.success !== true ||
      typeof data.message !== 'string' ||
      !data.message.trim() ||
      data.language !== request.language
    ) {
      throw new ApiError(
        'unknown',
        'Invalid chatbot response',
      );
    }

    const now = Date.now();

    const userMessage = createUserMessage(
      request,
      text,
      now,
    );

    const reply: ChatMessage = {
      id: createId('msg'),

      role: 'assistant',

      text: data.message.trim(),

      language: request.language,

      createdAt: new Date(now + 1).toISOString(),

      status: 'sent',

      model:
        typeof data.model === 'string'
          ? data.model
          : undefined,

      source:
        typeof data.source === 'string'
          ? data.source
          : undefined,

      knowledgeGrounded:
        data.knowledge_grounded === true,

      sources: parseSources(data.sources),

      suggestedAction: parseAction(
        data.suggested_action,
      ),
    };

    await appendToConversation(
      key,
      [userMessage, reply],
    );

    return {
      userMessage,
      reply,
    };
  }

  async getConversationHistory(
    farmerId: string,
  ): Promise<ChatMessage[]> {
    return readConversation(
      liveStorageKey(farmerId),
    );
  }

  async clearConversation(
    farmerId: string,
  ): Promise<void> {
    await removeItem(
      liveStorageKey(farmerId),
    );
  }
}

export const chatbotApi: ChatbotService =
  new ApiChatbotService();