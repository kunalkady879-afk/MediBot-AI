import React, { useState } from 'react';
import {
  Check,
  Info,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import type { BackendConnectionState, Conversation } from '../../types/chat';
import type { ThemePreference } from '../../types/theme';
import { BrandLogo } from '../Common/BrandLogo';
import { ThemeToggle } from '../ThemeToggle/ThemeToggle';

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation: (id: string, title: string) => void;
  onDeleteConversation: (id: string) => void;
  onOpenClearConfirm: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  themePreference: ThemePreference;
  onChangeTheme: (theme: ThemePreference) => void;
  connectionState: BackendConnectionState;
}

function formatShortDate(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeConversationId,
  isCollapsed,
  isMobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  onOpenClearConfirm,
  onOpenSettings,
  onOpenAbout,
  themePreference,
  onChangeTheme,
  connectionState,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredConversations = normalizedQuery
    ? conversations.filter(
        (conv) =>
          conv.title.toLowerCase().includes(normalizedQuery) ||
          conv.messages.some((msg) =>
            msg.content.toLowerCase().includes(normalizedQuery)
          )
      )
    : conversations;

  const startEditing = (conv: Conversation) => {
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const commitEditing = () => {
    if (editingId && editingTitle.trim()) {
      onRenameConversation(editingId, editingTitle.trim());
    }
    setEditingId(null);
    setEditingTitle('');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingTitle('');
  };

  const statusDotColor =
    connectionState === 'connected'
      ? 'bg-emerald-500'
      : connectionState === 'unconfigured'
        ? 'bg-amber-500'
        : connectionState === 'offline'
          ? 'bg-red-500'
          : 'bg-brand-muted animate-pulse';

  const statusLabel =
    connectionState === 'connected'
      ? 'AI Service Online'
      : connectionState === 'unconfigured'
        ? 'Gemini Key Missing'
        : connectionState === 'offline'
          ? 'Backend Offline'
          : 'Checking Backend';

  const renderSidebarBody = (mobile: boolean) => (
    <div className="flex h-full flex-col bg-brand-card text-brand-text">
      {/* Header / Brand */}
      <div className="flex items-center justify-between gap-2 border-b border-brand-border px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandLogo size={32} className="shrink-0" />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-tight text-brand-text">
              MediBot AI
            </div>
            <div className="truncate text-[11px] text-brand-muted">
              Your Intelligent Medical Assistant
            </div>
          </div>
        </div>
        {mobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="rounded-lg p-1.5 text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* New Chat + Search */}
      <div className="space-y-2.5 p-3">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            if (mobile) onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-opacity hover:opacity-95"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-foreground)',
          }}
        >
          <Plus className="h-4 w-4" />
          <span>New Chat</span>
        </button>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-brand-muted"
            aria-hidden="true"
          />
          <input
            id={
              mobile
                ? 'mobile-conversation-search'
                : 'desktop-conversation-search'
            }
            name="conversationSearch"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="w-full rounded-xl border border-brand-border bg-brand-bg py-2 pl-8 pr-8 text-xs text-brand-text placeholder:text-brand-muted focus:border-brand-accent focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-brand-muted hover:text-brand-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-3 medibot-scroll">
        <div className="mb-1.5 flex items-center justify-between px-2 pt-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
            Recent Conversations
          </span>
          {conversations.length > 0 && (
            <span className="text-[11px] text-brand-muted">
              {conversations.length}
            </span>
          )}
        </div>

        {filteredConversations.length === 0 ? (
          <div className="rounded-xl border border-dashed border-brand-border bg-brand-bg/50 px-3 py-5 text-center text-xs text-brand-muted">
            {searchQuery
              ? 'No matching conversations found.'
              : 'Your recent consultations will appear here.'}
          </div>
        ) : (
          <ul className="space-y-1" aria-label="Conversation history">
            {filteredConversations.map((conv) => {
              const isActive = conv.id === activeConversationId;
              const isEditing = editingId === conv.id;

              return (
                <li key={conv.id}>
                  <div
                    className={`group relative flex items-center gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                      isActive
                        ? 'bg-brand-accent-soft text-brand-text'
                        : 'text-brand-text hover:bg-brand-bg'
                    }`}
                  >
                    {isActive && (
                      <span
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-accent"
                        aria-hidden="true"
                      />
                    )}

                    <MessageSquare
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-brand-accent' : 'text-brand-muted'
                      }`}
                    />

                    {isEditing ? (
                      <div className="flex min-w-0 flex-1 items-center gap-1">
                        <input
                          id={
                            mobile
                              ? 'mobile-rename-conversation'
                              : 'desktop-rename-conversation'
                          }
                          name="conversationTitle"
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitEditing();
                            } else if (e.key === 'Escape') {
                              cancelEditing();
                            }
                          }}
                          autoFocus
                          aria-label="Rename conversation title"
                          className="min-w-0 flex-1 rounded-md border border-brand-accent bg-brand-card px-2 py-1 text-xs text-brand-text focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={commitEditing}
                          aria-label="Save conversation name"
                          className="rounded p-1 text-brand-accent hover:bg-brand-card"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditing}
                          aria-label="Cancel rename"
                          className="rounded p-1 text-brand-muted hover:bg-brand-card"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectConversation(conv.id);
                            if (mobile) onCloseMobile();
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="truncate text-xs font-medium">
                            {conv.title}
                          </div>
                          <div className="truncate text-[10px] text-brand-muted">
                            {conv.messages.length} msg
                            {conv.messages.length === 1 ? '' : 's'}
                            {conv.updatedAt
                              ? ` · ${formatShortDate(conv.updatedAt)}`
                              : ''}
                          </div>
                        </button>

                        <div
                          className={`flex shrink-0 items-center gap-0.5 ${
                            isActive || mobile
                              ? 'opacity-100'
                              : 'opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => startEditing(conv)}
                            aria-label={`Rename ${conv.title}`}
                            title="Rename"
                            className="rounded-lg p-1.5 text-brand-muted transition-colors hover:bg-brand-card hover:text-brand-text"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteConversation(conv.id)}
                            aria-label={`Delete ${conv.title}`}
                            title="Delete"
                            className="rounded-lg p-1.5 text-brand-muted transition-colors hover:bg-brand-card hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Footer Utilities */}
      <div className="space-y-2 border-t border-brand-border p-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-[11px] text-brand-muted">
            <span className={`h-2 w-2 rounded-full ${statusDotColor}`} />
            <span>{statusLabel}</span>
          </div>
          <ThemeToggle
            preference={themePreference}
            onChange={onChangeTheme}
            compact
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              if (mobile) onCloseMobile();
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-brand-border bg-brand-bg px-2.5 py-2 text-xs font-medium text-brand-text transition-colors hover:bg-brand-accent-soft"
          >
            <Settings className="h-3.5 w-3.5 text-brand-muted" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenAbout();
              if (mobile) onCloseMobile();
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-brand-border bg-brand-bg px-2.5 py-2 text-xs font-medium text-brand-text transition-colors hover:bg-brand-accent-soft"
          >
            <Info className="h-3.5 w-3.5 text-brand-muted" />
            <span>About</span>
          </button>
        </div>

        {conversations.length > 0 && (
          <button
            type="button"
            onClick={onOpenClearConfirm}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-brand-muted transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear all history</span>
          </button>
        )}

        <p className="px-1 text-center text-[10px] leading-snug text-brand-muted">
          Educational only · History saved locally in your browser. Avoid
          entering sensitive personal IDs.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary sidebar"
        className={`hidden shrink-0 border-r border-brand-border bg-brand-card transition-[width] duration-200 lg:flex lg:flex-col ${
          isCollapsed ? 'w-[68px]' : 'w-72'
        }`}
      >
        {isCollapsed ? (
          <div className="flex h-full flex-col items-center justify-between py-3.5">
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="rounded-xl p-1.5 transition-colors hover:bg-brand-accent-soft"
              >
                <BrandLogo size={32} />
              </button>
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand navigation"
                title="Expand sidebar"
                className="rounded-xl p-2 text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onNewChat}
                aria-label="New Chat"
                title="New Chat"
                className="rounded-xl p-2.5 transition-opacity hover:opacity-95"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-foreground)',
                }}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Settings"
                title="Settings"
                className="rounded-xl p-2 text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text"
              >
                <Settings className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenAbout}
                aria-label="About and medical disclaimer"
                title="About & Disclaimer"
                className="rounded-xl p-2 text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text"
              >
                <Info className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          renderSidebarBody(false)
        )}
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation drawer"
            className="relative z-10 h-full w-72 max-w-[85vw] border-r border-brand-border bg-brand-card shadow-card"
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
};
