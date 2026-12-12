import type { ChatMessage, Conversation } from '../types/chat';
import type { ThemePreference } from '../types/theme';

export const CONVERSATIONS_STORAGE_KEY = 'medibot_conversations_v1';
export const ACTIVE_CONVERSATION_STORAGE_KEY = 'medibot_active_conversation_v1';
export const THEME_STORAGE_KEY = 'medibot_theme';

export interface StorageAdapter {
  loadConversations(): Conversation[];
  saveConversations(conversations: Conversation[]): { ok: boolean; error?: string };
  loadActiveConversationId(): string | null;
  saveActiveConversationId(id: string | null): void;
  clearAllConversations(): void;
  loadTheme(): ThemePreference;
  saveTheme(theme: ThemePreference): void;
}

function isValidMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    (candidate.role === 'user' || candidate.role === 'assistant') &&
    typeof candidate.content === 'string' &&
    typeof candidate.timestamp === 'string'
  );
}

function sanitizeMessages(messages: unknown): ChatMessage[] {
  if (!Array.isArray(messages)) return [];
  return messages.filter(isValidMessage).map((msg) => {
    if (msg.status === 'loading') {
      return {
        ...msg,
        status: 'error',
        errorMessage: 'Response interrupted before completion. Click Retry to resend.',
      };
    }
    return msg;
  });
}

function isValidConversation(value: unknown): value is Conversation {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    Array.isArray(candidate.messages) &&
    typeof candidate.createdAt === 'string' &&
    typeof candidate.updatedAt === 'string'
  );
}

export class LocalConversationStorage implements StorageAdapter {
  loadConversations(): Conversation[] {
    try {
      const raw = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(isValidConversation)
        .map((conv) => ({
          ...conv,
          messages: sanitizeMessages(conv.messages),
        }))
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
    } catch {
      return [];
    }
  }

  saveConversations(conversations: Conversation[]): {
    ok: boolean;
    error?: string;
  } {
    try {
      window.localStorage.setItem(
        CONVERSATIONS_STORAGE_KEY,
        JSON.stringify(conversations)
      );
      return { ok: true };
    } catch (error) {
      const message =
        error instanceof Error && error.name === 'QuotaExceededError'
          ? 'Browser storage limit reached. Consider deleting older conversations.'
          : 'Unable to save conversation history to local browser storage.';
      return { ok: false, error: message };
    }
  }

  loadActiveConversationId(): string | null {
    try {
      return window.localStorage.getItem(ACTIVE_CONVERSATION_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  saveActiveConversationId(id: string | null): void {
    try {
      if (id) {
        window.localStorage.setItem(ACTIVE_CONVERSATION_STORAGE_KEY, id);
      } else {
        window.localStorage.removeItem(ACTIVE_CONVERSATION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  }

  clearAllConversations(): void {
    try {
      window.localStorage.removeItem(CONVERSATIONS_STORAGE_KEY);
      window.localStorage.removeItem(ACTIVE_CONVERSATION_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }

  loadTheme(): ThemePreference {
    try {
      const value = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (value === 'light' || value === 'dark' || value === 'system') {
        return value;
      }
      return 'system';
    } catch {
      return 'system';
    }
  }

  saveTheme(theme: ThemePreference): void {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }
}

export const storageService: StorageAdapter = new LocalConversationStorage();
