import type { SafetyMetadata } from './api';

export type MessageRole = 'user' | 'assistant';

export type MessageStatus = 'sent' | 'loading' | 'error' | 'aborted';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  status?: MessageStatus;
  errorMessage?: string;
  safety?: SafetyMetadata;
  model?: string | null;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface SuggestedPromptCategory {
  id: string;
  title: string;
  description: string;
  prompt: string;
  iconName:
    | 'stethoscope'
    | 'pill'
    | 'apple'
    | 'heart-pulse'
    | 'shield-alert'
    | 'brain';
}

export type BackendConnectionState =
  | 'checking'
  | 'connected'
  | 'unconfigured'
  | 'offline';
