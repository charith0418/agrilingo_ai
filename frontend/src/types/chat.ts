import type { ISODateString, Language } from './common';

export type ChatRole = 'user' | 'assistant';
export type ChatMessageStatus = 'sent' | 'sending' | 'failed';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  language: Language;
  createdAt: ISODateString;
  status: ChatMessageStatus;
}

export type ChatSuggestionCategory = 'disease' | 'fertilizer' | 'varieties' | 'field';

export interface SendMessageRequest {
  farmerId: string;
  message: string;
  language: Language;
}

export interface SendMessageResponse {
  userMessage: ChatMessage;
  reply: ChatMessage;
}
