import React, { useEffect, useRef } from 'react';
import type { ChatMessage } from '../../types/chat';
import { MessageBubble } from '../Message/MessageBubble';
import { WelcomeScreen } from './WelcomeScreen';

interface ChatAreaProps {
  messages: ChatMessage[];
  isBusy: boolean;
  onSelectPrompt: (prompt: string) => void;
  onRetryMessage: (assistantMessageId: string) => void;
  onRegenerateMessage: (assistantMessageId: string) => void;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  isBusy,
  onSelectPrompt,
  onRetryMessage,
  onRegenerateMessage,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);
  const lastMessage = messages[messages.length - 1];
  const lastSignature = lastMessage
    ? `${lastMessage.id}:${lastMessage.status ?? 'sent'}:${lastMessage.content.length}`
    : 'empty';

  useEffect(() => {
    if (messages.length === 0) {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
      return;
    }
    if (bottomAnchorRef.current) {
      bottomAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, lastSignature]);

  return (
    <div
      ref={scrollContainerRef}
      className="flex-1 overflow-y-auto medibot-scroll"
    >
      {messages.length === 0 ? (
        <div className="flex min-h-full items-center justify-center">
          <WelcomeScreen onSelectPrompt={onSelectPrompt} />
        </div>
      ) : (
        <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6">
          {messages.map((msg, idx) => {
            const isLastAssistant =
              msg.role === 'assistant' && idx === messages.length - 1;
            const canRetry =
              msg.role === 'assistant' &&
              (msg.status === 'error' || msg.status === 'aborted') &&
              isLastAssistant;
            const canRegenerate =
              msg.role === 'assistant' &&
              (!msg.status || msg.status === 'sent') &&
              isLastAssistant;

            return (
              <MessageBubble
                key={msg.id}
                message={msg}
                isBusy={isBusy}
                onRetry={canRetry ? () => onRetryMessage(msg.id) : undefined}
                onRegenerate={
                  canRegenerate ? () => onRegenerateMessage(msg.id) : undefined
                }
              />
            );
          })}
          <div ref={bottomAnchorRef} className="h-2" aria-hidden="true" />
        </div>
      )}
    </div>
  );
};
