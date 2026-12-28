import { CHAT_INTENTS, FALLBACK_REPLY, type ChatIntent } from '@/mocks/chatbot';
import type { Language } from '@/types';

function normalize(text: string): string {
  return text.replace(/[\u200C\u200D]/g, '').toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesKeyword(text: string, keyword: string): boolean {
  const kw = normalize(keyword);
  if (!/^[a-z ]+$/.test(kw)) return text.includes(kw);
  const suffix = kw.trim().length <= 3 ? '(?![a-z])' : '';
  return new RegExp(`(^|[^a-z])${escapeRegExp(kw)}${suffix}`).test(text);
}

export function findIntent(message: string): ChatIntent | undefined {
  const text = normalize(message);
  let best: { intent: ChatIntent; score: number } | undefined;
  for (const intent of CHAT_INTENTS) {
    const score = intent.keywords.filter((k) => matchesKeyword(text, k)).length;
    if (score > 0 && (!best || score > best.score)) best = { intent, score };
  }
  return best?.intent;
}

export function getMockReply(message: string, language: Language): string {
  return (findIntent(message)?.reply ?? FALLBACK_REPLY)[language];
}
