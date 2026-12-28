import type { ISODateString, Language } from './common';

export type ChatRole = 'user' | 'assistant';

export type ChatMessageStatus =
  | 'sent'
  | 'sending'
  | 'failed';

export type ChatSuggestedAction =
  | 'disease_detection'
  | 'fertilizer_calculator'
  | 'volunteer_consultation';

export interface ChatKnowledgeSource {
  publisher: string;
  url: string;
}

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  language: Language;
  createdAt: ISODateString;
  status: ChatMessageStatus;

  model?: string;
  source?: string;
  knowledgeGrounded?: boolean;
  sources?: ChatKnowledgeSource[];
  suggestedAction?: ChatSuggestedAction | null;
}

export type ChatSuggestionCategory =
  | 'disease'
  | 'fertilizer'
  | 'varieties'
  | 'field';

export interface SendMessageRequest {
  farmerId: string;
  message: string;
  language: Language;
}

export interface SendMessageResponse {
  userMessage: ChatMessage;
  reply: ChatMessage;
}