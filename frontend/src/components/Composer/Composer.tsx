import React, { useEffect, useState } from 'react';
import { ArrowUp, Square } from 'lucide-react';

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  isGenerating: boolean;
  maxLength: number;
  textareaRef?: React.RefObject<HTMLTextAreaElement>;
}

export const Composer: React.FC<ComposerProps> = ({
  value,
  onChange,
  onSend,
  onStop,
  isGenerating,
  maxLength,
  textareaRef,
}) => {
  const [validationError, setValidationError] = useState<string | null>(null);

  const trimmedLength = value.trim().length;
  const isOverLimit = value.length > maxLength;
  const canSend = trimmedLength > 0 && !isOverLimit && !isGenerating;

  useEffect(() => {
    const el = textareaRef?.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value, textareaRef]);

  const attemptSend = () => {
    if (isGenerating) return;
    if (trimmedLength === 0) {
      setValidationError('Please enter a health or medical question first.');
      return;
    }
    if (isOverLimit) {
      setValidationError(
        `Please shorten your message to ${maxLength.toLocaleString()} characters or fewer.`
      );
      return;
    }
    setValidationError(null);
    onSend();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      attemptSend();
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (validationError) setValidationError(null);
    onChange(event.target.value);
  };

  const nearLimit = value.length >= Math.floor(maxLength * 0.85);

  return (
    <div className="border-t border-brand-border bg-brand-bg/95 px-3 py-3 backdrop-blur-sm sm:px-6 sm:py-4">
      <div className="mx-auto w-full max-w-3xl">
        <div
          className={`flex items-end gap-2 rounded-2xl border bg-brand-card p-2 shadow-subtle transition-colors ${
            isOverLimit
              ? 'border-red-500'
              : 'border-brand-border focus-within:border-brand-accent'
          }`}
        >
          <textarea
            id="chat-composer-input"
            name="message"
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            disabled={isGenerating}
            placeholder="Ask MediBot anything about your health..."
            aria-label="Ask MediBot anything about your health"
            className="max-h-40 min-h-[68px] flex-1 resize-none bg-transparent px-2.5 py-2.5 text-sm leading-relaxed text-brand-text placeholder:text-brand-muted focus:outline-none disabled:cursor-not-allowed disabled:opacity-70 sm:min-h-[46px] sm:text-[0.9375rem]"
          />

          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generation"
              title="Stop generation"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-accent-soft text-brand-accent transition-colors hover:opacity-90"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={attemptSend}
              disabled={!canSend}
              aria-label="Send message"
              title="Send message (Enter)"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-foreground)',
              }}
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-brand-muted">
          <p>
            {validationError ? (
              <span className="font-medium text-red-600 dark:text-red-400">
                {validationError}
              </span>
            ) : (
              <span>
                Educational health information only — not a medical diagnosis.
                Press <kbd className="rounded border border-brand-border px-1 py-0.5 text-[10px]">Enter</kbd> to send, <kbd className="rounded border border-brand-border px-1 py-0.5 text-[10px]">Shift+Enter</kbd> for a new line.
              </span>
            )}
          </p>
          {value.length > 0 && (
            <span
              className={
                isOverLimit
                  ? 'font-semibold text-red-600 dark:text-red-400'
                  : nearLimit
                    ? 'font-medium text-amber-600 dark:text-amber-400'
                    : ''
              }
            >
              {value.length.toLocaleString()} / {maxLength.toLocaleString()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
