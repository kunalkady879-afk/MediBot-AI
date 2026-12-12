import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Info,
  Menu,
  PanelLeftOpen,
  RefreshCw,
  Settings,
  WifiOff,
} from 'lucide-react';
import { BrandLogo } from '../components/Common/BrandLogo';
import { ConfirmModal } from '../components/Common/ConfirmModal';
import { ChatArea } from '../components/Chat/ChatArea';

const AboutModal = lazy(() =>
  import('../components/Common/AboutModal').then((m) => ({
    default: m.AboutModal,
  }))
);
const SettingsModal = lazy(() =>
  import('../components/Common/SettingsModal').then((m) => ({
    default: m.SettingsModal,
  }))
);
import { Composer } from '../components/Composer/Composer';
import { Sidebar } from '../components/Sidebar/Sidebar';
import { useConversations } from '../features/conversations/useConversations';
import { useTheme } from '../hooks/useTheme';
import {
  ApiClientError,
  fetchHealth,
  fetchPublicConfig,
  sendChatMessage,
} from '../services/api';
import type { PublicConfigApiResponse } from '../types/api';
import type { BackendConnectionState, ChatMessage } from '../types/chat';

const DEFAULT_MAX_MESSAGE_LENGTH = 4000;
const DEFAULT_MAX_HISTORY_MESSAGES = 16;

interface ChatPageProps {
  initialModal?: 'about' | 'settings' | null;
}

export const ChatPage: React.FC<ChatPageProps> = ({ initialModal = null }) => {
  const navigate = useNavigate();
  const { conversationId: routeConversationId } = useParams<{
    conversationId?: string;
  }>();

  const { themePreference, setTheme } = useTheme();
  const {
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
    createMessageId,
  } = useConversations();

  const [inputValue, setInputValue] = useState('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const [isSettingsOpen, setIsSettingsOpen] = useState(
    initialModal === 'settings'
  );
  const [isAboutOpen, setIsAboutOpen] = useState(initialModal === 'about');
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);

  const [connectionState, setConnectionState] =
    useState<BackendConnectionState>('checking');
  const [connectionMessage, setConnectionMessage] = useState<string | null>(
    null
  );
  const [backendConfig, setBackendConfig] =
    useState<PublicConfigApiResponse | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Sync HashRouter conversation param when present
  useEffect(() => {
    if (
      routeConversationId &&
      conversations.some((c) => c.id === routeConversationId) &&
      routeConversationId !== activeConversationId
    ) {
      selectConversation(routeConversationId);
    }
  }, [
    routeConversationId,
    conversations,
    activeConversationId,
    selectConversation,
  ]);

  const checkBackend = useCallback(async () => {
    setConnectionState('checking');
    try {
      const [health, config] = await Promise.all([
        fetchHealth(),
        fetchPublicConfig().catch(() => null),
      ]);
      setBackendConfig(config);
      if (health.ai_configured) {
        setConnectionState('connected');
        setConnectionMessage(null);
      } else {
        setConnectionState('unconfigured');
        setConnectionMessage(
          'Backend is running, but GEMINI_API_KEY is not configured yet.'
        );
      }
    } catch (error) {
      setConnectionState('offline');
      if (error instanceof ApiClientError) {
        setConnectionMessage(error.message);
      } else {
        setConnectionMessage(
          'Unable to reach MediBot AI backend. Please verify the API server is running.'
        );
      }
    }
  }, []);

  useEffect(() => {
    void checkBackend();
  }, [checkBackend]);

  // Abort any pending request on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const maxMessageLength =
    backendConfig?.max_message_length ?? DEFAULT_MAX_MESSAGE_LENGTH;
  const maxHistoryMessages =
    backendConfig?.max_history_messages ?? DEFAULT_MAX_HISTORY_MESSAGES;

  const dispatchChatRequest = useCallback(
    async (params: {
      conversationId: string;
      promptText: string;
      historyMessages: ChatMessage[];
      assistantMessageId: string;
    }) => {
      const { conversationId, promptText, historyMessages, assistantMessageId } =
        params;

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsGenerating(true);

      const historyPayload = historyMessages
        .filter(
          (m) =>
            (!m.status || m.status === 'sent') && Boolean(m.content.trim())
        )
        .slice(-maxHistoryMessages)
        .map((m) => ({
          role: m.role,
          content: m.content,
          timestamp: m.timestamp,
        }));

      try {
        const result = await sendChatMessage(
          {
            conversation_id: conversationId,
            message: promptText,
            history: historyPayload,
          },
          controller.signal
        );

        updateMessage(conversationId, assistantMessageId, (msg) => ({
          ...msg,
          content: result.response,
          timestamp: result.timestamp,
          status: 'sent',
          errorMessage: undefined,
          safety: result.safety,
          model: result.model,
        }));

        if (result.safety.source === 'ai') {
          setConnectionState('connected');
          setConnectionMessage(null);
        }
      } catch (error) {
        if (error instanceof ApiClientError && error.isAborted) {
          updateMessage(conversationId, assistantMessageId, (msg) => ({
            ...msg,
            status: 'aborted',
            errorMessage: 'Response generation was stopped.',
          }));
          return;
        }

        const message =
          error instanceof ApiClientError
            ? error.message
            : 'An unexpected error occurred while contacting MediBot AI.';

        if (error instanceof ApiClientError) {
          if (error.code === 'ai_not_configured') {
            setConnectionState('unconfigured');
            setConnectionMessage(message);
          } else if (
            error.code === 'network_error' ||
            error.code === 'missing_api_url'
          ) {
            setConnectionState('offline');
            setConnectionMessage(message);
          }
        }

        updateMessage(conversationId, assistantMessageId, (msg) => ({
          ...msg,
          status: 'error',
          errorMessage: message,
        }));
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsGenerating(false);
      }
    },
    [maxHistoryMessages, updateMessage]
  );

  const handleSend = useCallback(async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isGenerating || inputValue.length > maxMessageLength) return;

    const conversation = ensureActiveConversation();
    const priorMessages = conversation.messages;

    const userMsg: ChatMessage = {
      id: createMessageId(),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
      status: 'sent',
    };

    const assistantMsgId = createMessageId();
    const loadingAssistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      status: 'loading',
    };

    setInputValue('');
    appendMessages(conversation.id, [userMsg, loadingAssistantMsg], trimmed);

    if (routeConversationId !== conversation.id) {
      navigate(`/chat/${conversation.id}`, { replace: true });
    }

    await dispatchChatRequest({
      conversationId: conversation.id,
      promptText: trimmed,
      historyMessages: priorMessages,
      assistantMessageId: assistantMsgId,
    });
  }, [
    inputValue,
    isGenerating,
    maxMessageLength,
    ensureActiveConversation,
    createMessageId,
    appendMessages,
    routeConversationId,
    navigate,
    dispatchChatRequest,
  ]);

  const handleStop = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const handleRetryOrRegenerate = useCallback(
    async (assistantMessageId: string) => {
      if (!activeConversation || isGenerating) return;
      const messages = activeConversation.messages;
      const assistantIdx = messages.findIndex(
        (m) => m.id === assistantMessageId
      );
      if (assistantIdx <= 0) return;

      // Find preceding user message
      let userIdx = assistantIdx - 1;
      while (userIdx >= 0 && messages[userIdx].role !== 'user') {
        userIdx -= 1;
      }
      if (userIdx < 0) return;

      const userPrompt = messages[userIdx].content;
      const priorHistory = messages.slice(0, userIdx);

      updateMessage(activeConversation.id, assistantMessageId, (msg) => ({
        ...msg,
        content: '',
        status: 'loading',
        errorMessage: undefined,
        safety: undefined,
      }));

      await dispatchChatRequest({
        conversationId: activeConversation.id,
        promptText: userPrompt,
        historyMessages: priorHistory,
        assistantMessageId,
      });
    },
    [activeConversation, isGenerating, updateMessage, dispatchChatRequest]
  );

  const handleSelectPrompt = useCallback((prompt: string) => {
    setInputValue(prompt);
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  }, []);

  const handleNewChat = useCallback(() => {
    if (isGenerating) {
      abortControllerRef.current?.abort();
    }
    const created = startNewConversation();
    setInputValue('');
    navigate(`/chat/${created.id}`);
  }, [isGenerating, startNewConversation, navigate]);

  const handleSelectConversation = useCallback(
    (id: string) => {
      if (isGenerating) {
        abortControllerRef.current?.abort();
      }
      selectConversation(id);
      navigate(`/chat/${id}`);
    },
    [isGenerating, selectConversation, navigate]
  );

  const handleDeleteConversation = useCallback(
    (id: string) => {
      deleteConversation(id);
      if (activeConversationId === id) {
        navigate('/');
      }
    },
    [deleteConversation, activeConversationId, navigate]
  );

  const handleClearAllConfirm = useCallback(() => {
    if (isGenerating) {
      abortControllerRef.current?.abort();
    }
    clearAllConversations();
    setIsClearConfirmOpen(false);
    navigate('/');
  }, [isGenerating, clearAllConversations, navigate]);

  const messages = activeConversation?.messages ?? [];

  return (
    <div className="flex h-full w-full overflow-hidden bg-brand-bg text-brand-text">
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onRenameConversation={renameConversation}
        onDeleteConversation={handleDeleteConversation}
        onOpenClearConfirm={() => setIsClearConfirmOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenAbout={() => setIsAboutOpen(true)}
        themePreference={themePreference}
        onChangeTheme={setTheme}
        connectionState={connectionState}
      />

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-brand-border bg-brand-card/90 px-3 py-2.5 backdrop-blur-sm sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl p-2 text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {isSidebarCollapsed && (
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed(false)}
                aria-label="Expand sidebar"
                className="hidden rounded-xl p-2 text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text lg:inline-flex"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}

            <div className="flex items-center gap-2 lg:hidden">
              <BrandLogo size={26} />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-brand-text">
                {activeConversation?.title && activeConversation.messages.length > 0
                  ? activeConversation.title
                  : 'MediBot AI'}
              </h2>
              <p className="hidden truncate text-[11px] text-brand-muted sm:block">
                Your Intelligent Medical Assistant · Educational Healthcare AI
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              aria-label="Medical disclaimer and about MediBot AI"
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-brand-bg px-2.5 py-1.5 text-xs font-medium text-brand-text transition-colors hover:bg-brand-accent-soft"
            >
              <Info className="h-3.5 w-3.5 text-brand-accent" />
              <span className="hidden sm:inline">Disclaimer</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="Open settings"
              className="rounded-xl border border-brand-border bg-brand-bg p-1.5 text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text lg:hidden"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Content Landmark */}
        <main className="flex min-h-0 flex-1 flex-col">
          {/* Backend Status / Storage Warning Banner */}
          {(connectionState === 'offline' ||
            connectionState === 'unconfigured') &&
            connectionMessage && (
              <div
                role="status"
                className="border-b px-4 py-2.5 text-xs sm:px-6"
                style={{
                  backgroundColor:
                    connectionState === 'offline'
                      ? 'var(--danger-bg)'
                      : 'var(--warning-bg)',
                  borderColor:
                    connectionState === 'offline'
                      ? 'var(--danger-border)'
                      : 'var(--warning-border)',
                  color:
                    connectionState === 'offline'
                      ? 'var(--danger-text)'
                      : 'var(--warning-text)',
                }}
              >
                <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {connectionState === 'offline' ? (
                      <WifiOff className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{connectionMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void checkBackend()}
                    className="inline-flex items-center gap-1 rounded-lg border border-current/25 bg-brand-card px-2.5 py-1 text-[11px] font-medium text-brand-text transition-colors hover:bg-brand-accent-soft"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Retry Connection</span>
                  </button>
                </div>
              </div>
            )}

          {storageWarning && (
            <div
              role="status"
              className="border-b px-4 py-2 text-xs"
              style={{
                backgroundColor: 'var(--warning-bg)',
                borderColor: 'var(--warning-border)',
                color: 'var(--warning-text)',
              }}
            >
              <div className="mx-auto max-w-3xl">{storageWarning}</div>
            </div>
          )}

          {/* Chat History / Welcome Screen */}
          <ChatArea
            messages={messages}
            isBusy={isGenerating}
            onSelectPrompt={handleSelectPrompt}
            onRetryMessage={(id) => void handleRetryOrRegenerate(id)}
            onRegenerateMessage={(id) => void handleRetryOrRegenerate(id)}
          />

          {/* Composer */}
          <Composer
            value={inputValue}
            onChange={setInputValue}
            onSend={() => void handleSend()}
            onStop={handleStop}
            isGenerating={isGenerating}
            maxLength={maxMessageLength}
            textareaRef={textareaRef}
          />
        </main>
      </div>

      {/* Modals */}
      <Suspense fallback={null}>
        {isSettingsOpen && (
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => {
              setIsSettingsOpen(false);
              if (initialModal === 'settings') navigate('/');
            }}
            themePreference={themePreference}
            onChangeTheme={setTheme}
            connectionState={connectionState}
            backendConfig={backendConfig}
            onRefreshConnection={() => void checkBackend()}
            conversationCount={conversations.length}
            onRequestClearAll={() => setIsClearConfirmOpen(true)}
          />
        )}

        {isAboutOpen && (
          <AboutModal
            isOpen={isAboutOpen}
            onClose={() => {
              setIsAboutOpen(false);
              if (initialModal === 'about') navigate('/');
            }}
            disclaimer={backendConfig?.disclaimer}
          />
        )}
      </Suspense>

      <ConfirmModal
        isOpen={isClearConfirmOpen}
        title="Clear all conversation history?"
        description="This permanently removes all saved MediBot AI conversations from this browser's local storage. This action cannot be undone."
        confirmLabel="Clear all history"
        cancelLabel="Keep history"
        destructive
        onConfirm={handleClearAllConfirm}
        onCancel={() => setIsClearConfirmOpen(false)}
      />
    </div>
  );
};
