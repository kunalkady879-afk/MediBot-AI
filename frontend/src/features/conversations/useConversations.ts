import { useCallback, useEffect, useMemo, useState } from 'react';
import { storageService } from '../../services/storage';
import type { ChatMessage, Conversation } from '../../types/chat';
import { generateConversationTitle } from './suggestions';

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyConversation(): Conversation {
  const now = new Date().toISOString();
  return {
    id: createId('conv'),
    title: 'New Chat',
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    storageService.loadConversations()
  );
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    () => {
      const savedActive = storageService.loadActiveConversationId();
      const existing = storageService.loadConversations();
      if (savedActive && existing.some((c) => c.id === savedActive)) {
        return savedActive;
      }
      return existing[0]?.id ?? null;
    }
  );
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    const result = storageService.saveConversations(conversations);
    if (!result.ok && result.error) {
      setStorageWarning(result.error);
    } else {
      setStorageWarning(null);
    }
  }, [conversations]);

  useEffect(() => {
    storageService.saveActiveConversationId(activeConversationId);
  }, [activeConversationId]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const selectConversation = useCallback((id: string | null) => {
    setActiveConversationId(id);
  }, []);

  const startNewConversation = useCallback((): Conversation => {
    const fresh = createEmptyConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveConversationId(fresh.id);
    return fresh;
  }, []);

  const ensureActiveConversation = useCallback((): Conversation => {
    const found = conversations.find((c) => c.id === activeConversationId);
    if (found) return found;
    const fresh = createEmptyConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveConversationId(fresh.id);
    return fresh;
  }, [conversations, activeConversationId]);

  const appendMessages = useCallback(
    (
      conversationId: string,
      newMessages: ChatMessage[],
      firstPromptForTitle?: string
    ) => {
      const now = new Date().toISOString();
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === conversationId);
        const targetList = exists
          ? prev
          : [
              {
                id: conversationId,
                title: 'New Chat',
                messages: [],
                createdAt: now,
                updatedAt: now,
              },
              ...prev,
            ];

        return targetList
          .map((conv) => {
            if (conv.id !== conversationId) return conv;
            const shouldAutoTitle =
              conv.messages.length === 0 &&
              (conv.title === 'New Chat' || !conv.title.trim()) &&
              Boolean(firstPromptForTitle);
            return {
              ...conv,
              title: shouldAutoTitle
                ? generateConversationTitle(firstPromptForTitle!)
                : conv.title,
              messages: [...conv.messages, ...newMessages],
              updatedAt: now,
            };
          })
          .sort(
            (a, b) =>
              new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          );
      });
    },
    []
  );

  const updateMessage = useCallback(
    (
      conversationId: string,
      messageId: string,
      updater: (message: ChatMessage) => ChatMessage
    ) => {
      const now = new Date().toISOString();
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            updatedAt: now,
            messages: conv.messages.map((msg) =>
              msg.id === messageId ? updater(msg) : msg
            ),
          };
        })
      );
    },
    []
  );

  const renameConversation = useCallback(
    (conversationId: string, nextTitle: string) => {
      const cleaned = nextTitle.trim();
      if (!cleaned) return;
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId ? { ...conv, title: cleaned } : conv
        )
      );
    },
    []
  );

  const deleteConversation = useCallback(
    (conversationId: string) => {
      setConversations((prev) => {
        const filtered = prev.filter((conv) => conv.id !== conversationId);
        if (activeConversationId === conversationId) {
          setActiveConversationId(filtered[0]?.id ?? null);
        }
        return filtered;
      });
    },
    [activeConversationId]
  );

  const clearAllConversations = useCallback(() => {
    setConversations([]);
    setActiveConversationId(null);
    storageService.clearAllConversations();
  }, []);

  return {
    conversations,
    activeConversation,
    activeConversationId,
    storageWarning,
    selectConversation,
    startNewConversation,
    ensureActiveConversation,
    appendMessages,
    updateMessage,
    renameConversation,
    deleteConversation,
    clearAllConversations,
    createMessageId: () => createId('msg'),
  };
}
