export type SafetyUrgencyLevel = 'normal' | 'caution' | 'emergency' | 'self_harm';

export interface EmergencyContactInfo {
  region: string;
  number: string;
  description: string;
}

export interface SafetyMetadata {
  is_emergency: boolean;
  urgency_level: SafetyUrgencyLevel;
  category: string | null;
  precautionary_notice: string | null;
  emergency_numbers: EmergencyContactInfo[];
  source: 'ai' | 'safety_override';
}

export interface ChatHistoryPayloadItem {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

export interface ChatApiRequest {
  conversation_id: string;
  message: string;
  history: ChatHistoryPayloadItem[];
}

export interface ChatApiResponse {
  conversation_id: string;
  response: string;
  timestamp: string;
  safety: SafetyMetadata;
  model?: string | null;
}

export interface HealthApiResponse {
  status: 'ok';
  service: string;
  version: string;
  ai_configured: boolean;
  timestamp: string;
}

export interface PublicConfigApiResponse {
  app_name: string;
  tagline: string;
  version: string;
  ai_configured: boolean;
  model: string;
  max_message_length: number;
  max_history_messages: number;
  rate_limit_requests: number;
  rate_limit_window_seconds: number;
  disclaimer: string;
}

export interface ApiErrorPayload {
  error?: string;
  message?: string;
  detail?: unknown;
}
