import type { Language } from '@/types';

const LOCALES: Record<Language, string> = {
  en: 'en-GB',
  si: 'si-LK',
  ta: 'ta-LK',
};

function safeFormat(date: Date, language: Language, options: Intl.DateTimeFormatOptions): string {
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(LOCALES[language], options).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-GB', options).format(date);
  }
}

export function formatDate(iso: string, language: Language): string {
  return safeFormat(new Date(iso), language, { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso: string, language: Language): string {
  return safeFormat(new Date(iso), language, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatTime(iso: string, language: Language): string {
  return safeFormat(new Date(iso), language, { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}
