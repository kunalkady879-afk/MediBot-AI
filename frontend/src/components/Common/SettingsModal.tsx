import React, { useEffect } from 'react';
import {
  CheckCircle2,
  Monitor,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import type { PublicConfigApiResponse } from '../../types/api';
import type { BackendConnectionState } from '../../types/chat';
import type { ThemePreference } from '../../types/theme';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  themePreference: ThemePreference;
  onChangeTheme: (theme: ThemePreference) => void;
  connectionState: BackendConnectionState;
  backendConfig: PublicConfigApiResponse | null;
  onRefreshConnection: () => void;
  conversationCount: number;
  onRequestClearAll: () => void;
}

const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  themePreference,
  onChangeTheme,
  connectionState,
  backendConfig,
  onRefreshConnection,
  conversationCount,
  onRequestClearAll,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-brand-border bg-brand-card p-6 shadow-card medibot-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2
            id="settings-modal-title"
            className="text-lg font-semibold text-brand-text"
          >
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text"
            aria-label="Close Settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* Appearance / Theme */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Appearance
            </h3>
            <p className="mt-1 text-xs text-brand-muted">
              Choose how MediBot AI looks across your browser session.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = themePreference === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onChangeTheme(option.value)}
                    aria-pressed={active}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'border-brand-accent bg-brand-accent-soft text-brand-accent'
                        : 'border-brand-border bg-brand-bg text-brand-text hover:bg-brand-accent-soft/60'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Backend Status */}
          <section className="rounded-xl border border-brand-border bg-brand-bg p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                Backend Service Status
              </h3>
              <button
                type="button"
                onClick={onRefreshConnection}
                className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border bg-brand-card px-2.5 py-1 text-xs font-medium text-brand-text transition-colors hover:bg-brand-accent-soft"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    connectionState === 'checking' ? 'animate-spin' : ''
                  }`}
                />
                <span>Check</span>
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2 text-sm">
              {connectionState === 'connected' && (
                <>
                  <CheckCircle2 className="h-4 w-4 text-brand-accent" />
                  <span className="font-medium text-brand-text">
                    Connected & AI Ready
                  </span>
                </>
              )}
              {connectionState === 'unconfigured' && (
                <>
                  <WifiOff className="h-4 w-4 text-amber-500" />
                  <span className="font-medium text-brand-text">
                    Backend Online — Gemini Key Not Configured
                  </span>
                </>
              )}
              {connectionState === 'offline' && (
                <>
                  <WifiOff className="h-4 w-4 text-red-500" />
                  <span className="font-medium text-brand-text">
                    Backend Unreachable
                  </span>
                </>
              )}
              {connectionState === 'checking' && (
                <span className="text-brand-muted">
                  Checking backend availability...
                </span>
              )}
            </div>

            {backendConfig && (
              <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-brand-border pt-3 text-xs">
                <div>
                  <dt className="text-brand-muted">Configured Model</dt>
                  <dd className="mt-0.5 font-medium text-brand-text">
                    {backendConfig.model}
                  </dd>
                </div>
                <div>
                  <dt className="text-brand-muted">Max Prompt Length</dt>
                  <dd className="mt-0.5 font-medium text-brand-text">
                    {backendConfig.max_message_length.toLocaleString()} chars
                  </dd>
                </div>
              </dl>
            )}
          </section>

          {/* Local History & Privacy */}
          <section className="rounded-xl border border-brand-border bg-brand-bg p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Local Storage & Privacy
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-brand-muted">
              Conversations ({conversationCount}) are stored exclusively in this
              browser&apos;s local storage. Avoid entering personally identifying
              or sensitive medical record details.
            </p>
            <div className="mt-3">
              <button
                type="button"
                disabled={conversationCount === 0}
                onClick={() => {
                  onClose();
                  onRequestClearAll();
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-brand-border bg-brand-card px-3.5 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear All Local History</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
