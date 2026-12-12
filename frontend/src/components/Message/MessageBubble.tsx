import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  PhoneCall,
  RefreshCw,
} from 'lucide-react';
import type { ChatMessage } from '../../types/chat';
import { BrandLogo } from '../Common/BrandLogo';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageBubbleProps {
  message: ChatMessage;
  onRetry?: () => void;
  onRegenerate?: () => void;
  isBusy?: boolean;
}

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  onRetry,
  onRegenerate,
  isBusy = false,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  if (message.role === 'user') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="flex justify-end"
      >
        <div className="max-w-[88%] sm:max-w-[78%]">
          <div
            className="rounded-2xl rounded-br-sm px-4 py-3 text-sm leading-relaxed shadow-subtle sm:text-[0.9375rem]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-foreground)',
            }}
          >
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
          <div className="mt-1 flex justify-end px-1 text-[11px] text-brand-muted">
            <time dateTime={message.timestamp}>
              {formatMessageTime(message.timestamp)}
            </time>
          </div>
        </div>
      </motion.div>
    );
  }

  const safety = message.safety;
  const isEmergency = safety?.is_emergency === true;
  const isCaution = !isEmergency && safety?.urgency_level === 'caution';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="flex items-start gap-3"
    >
      <div className="mt-0.5 hidden shrink-0 sm:block">
        <BrandLogo size={28} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="rounded-2xl rounded-tl-sm border border-brand-border bg-brand-card p-4 shadow-subtle sm:p-5">
          {/* Header */}
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="sm:hidden">
                <BrandLogo size={20} />
              </span>
              <span className="text-xs font-semibold text-brand-text">
                MediBot AI
              </span>
              {safety?.source === 'safety_override' && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    backgroundColor: 'var(--danger-bg)',
                    color: 'var(--danger-text)',
                  }}
                >
                  Emergency Safety Alert
                </span>
              )}
            </div>
            <time
              dateTime={message.timestamp}
              className="text-[11px] text-brand-muted"
            >
              {formatMessageTime(message.timestamp)}
            </time>
          </div>

          {/* Emergency or Caution Banner */}
          {isEmergency && safety?.precautionary_notice && (
            <div
              role="alert"
              className="mb-4 rounded-xl border p-3.5 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--danger-bg)',
                borderColor: 'var(--danger-border)',
                color: 'var(--danger-text)',
              }}
            >
              <div className="flex items-start gap-2.5">
                <PhoneCall className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">{safety.precautionary_notice}</p>
                  {safety.emergency_numbers.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {safety.emergency_numbers.map((contact) => (
                        <li key={`${contact.region}-${contact.number}`}>
                          <strong>{contact.region}:</strong> {contact.number} —{' '}
                          {contact.description}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {isCaution && safety?.precautionary_notice && (
            <div
              className="mb-4 rounded-xl border p-3 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--warning-bg)',
                borderColor: 'var(--warning-border)',
                color: 'var(--warning-text)',
              }}
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{safety.precautionary_notice}</span>
              </div>
            </div>
          )}

          {/* Body States */}
          {message.status === 'loading' && (
            <div
              className="space-y-2.5 py-1"
              role="status"
              aria-label="MediBot AI is preparing a response"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-brand-accent">
                <span className="inline-flex h-2 w-2 animate-ping rounded-full bg-brand-accent" />
                <span>Reviewing medical knowledge...</span>
              </div>
              <div className="h-3.5 w-3/4 animate-pulse rounded bg-brand-accent-soft" />
              <div className="h-3.5 w-full animate-pulse rounded bg-brand-accent-soft" />
              <div className="h-3.5 w-2/3 animate-pulse rounded bg-brand-accent-soft" />
            </div>
          )}

          {(message.status === 'error' || message.status === 'aborted') && (
            <div
              role="alert"
              className="rounded-xl border p-3.5 text-sm"
              style={{
                backgroundColor:
                  message.status === 'aborted'
                    ? 'var(--warning-bg)'
                    : 'var(--danger-bg)',
                borderColor:
                  message.status === 'aborted'
                    ? 'var(--warning-border)'
                    : 'var(--danger-border)',
                color:
                  message.status === 'aborted'
                    ? 'var(--warning-text)'
                    : 'var(--danger-text)',
              }}
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="flex-1">
                  <p className="font-medium">
                    {message.errorMessage ||
                      'Unable to retrieve a response from MediBot AI.'}
                  </p>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      disabled={isBusy}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-current/25 bg-brand-card px-3 py-1.5 text-xs font-medium text-brand-text transition-colors hover:bg-brand-accent-soft disabled:opacity-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {(!message.status || message.status === 'sent') && message.content && (
            <MarkdownRenderer content={message.content} />
          )}

          {/* Action Toolbar */}
          {(!message.status || message.status === 'sent') && message.content && (
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-brand-border pt-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text"
                  aria-label="Copy response"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-brand-accent" />
                      <span className="text-brand-accent">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                {onRegenerate && (
                  <button
                    type="button"
                    onClick={onRegenerate}
                    disabled={isBusy}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-brand-muted transition-colors hover:bg-brand-accent-soft hover:text-brand-text disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Regenerate response"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Regenerate</span>
                  </button>
                )}
              </div>

              {message.model && (
                <span className="text-[10px] text-brand-muted">
                  Educational AI · {message.model}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
