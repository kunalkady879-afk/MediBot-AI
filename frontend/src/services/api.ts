import type {
  ApiErrorPayload,
  ChatApiRequest,
  ChatApiResponse,
  HealthApiResponse,
  PublicConfigApiResponse,
} from '../types/api';

const DEFAULT_HEALTH_TIMEOUT_MS = 10000;
const DEFAULT_CHAT_TIMEOUT_MS = 65000;

export class ApiClientError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly isRetryable: boolean;
  readonly isAborted: boolean;

  constructor(
    message: string,
    options: {
      code?: string;
      status?: number;
      isRetryable?: boolean;
      isAborted?: boolean;
    } = {}
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.code = options.code ?? 'api_error';
    this.status = options.status;
    this.isRetryable = options.isRetryable ?? false;
    this.isAborted = options.isAborted ?? false;
  }
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (configured && configured.trim()) {
    return configured.trim().replace(/\/+$/, '');
  }
  if (import.meta.env.DEV || import.meta.env.MODE === 'test') {
    return 'http://127.0.0.1:8000';
  }
  return '';
}

function createLinkedController(
  timeoutMs: number,
  externalSignal?: AbortSignal
): { controller: AbortController; cleanup: () => void; didTimeout: () => boolean } {
  const controller = new AbortController();
  let timedOut = false;

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    controller,
    didTimeout: () => timedOut,
    cleanup: () => {
      window.clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  let payload: ApiErrorPayload | null = null;
  try {
    payload = (await response.json()) as ApiErrorPayload;
  } catch {
    payload = null;
  }

  const serverMessage =
    (typeof payload?.message === 'string' && payload.message.trim()) ||
    (typeof payload?.detail === 'string' && payload.detail.trim()) ||
    null;

  const code =
    typeof payload?.error === 'string' ? payload.error : `http_${response.status}`;

  if (response.status === 429) {
    return new ApiClientError(
      serverMessage ||
        'Too many requests right now. Please wait a moment and try again.',
      { code: 'rate_limit_exceeded', status: 429, isRetryable: true }
    );
  }

  if (response.status === 503 && code === 'ai_not_configured') {
    return new ApiClientError(
      serverMessage ||
        'Gemini API key is not configured on the backend server.',
      { code: 'ai_not_configured', status: 503, isRetryable: false }
    );
  }

  if (response.status >= 500) {
    return new ApiClientError(
      serverMessage ||
        'The MediBot AI service encountered a temporary problem. Please try again.',
      { code, status: response.status, isRetryable: true }
    );
  }

  return new ApiClientError(
    serverMessage || `Request failed with status ${response.status}.`,
    { code, status: response.status, isRetryable: false }
  );
}

async function requestJson<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST';
    body?: unknown;
    timeoutMs?: number;
    signal?: AbortSignal;
    retries?: number;
  } = {}
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiClientError(
      'Backend API URL is not configured (VITE_API_BASE_URL is missing).',
      { code: 'missing_api_url', isRetryable: false }
    );
  }

  const maxRetries = options.retries ?? 0;
  let lastError: ApiClientError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const { controller, cleanup, didTimeout } = createLinkedController(
      options.timeoutMs ?? DEFAULT_HEALTH_TIMEOUT_MS,
      options.signal
    );

    try {
      const response = await fetch(`${baseUrl}${path}`, {
        method: options.method ?? 'GET',
        headers: {
          Accept: 'application/json',
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      if (!response.ok) {
        const parsedError = await parseErrorResponse(response);
        if (parsedError.isRetryable && attempt < maxRetries) {
          lastError = parsedError;
          await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
          continue;
        }
        throw parsedError;
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof ApiClientError) {
        throw error;
      }
      if (error instanceof DOMException && error.name === 'AbortError') {
        if (didTimeout()) {
          const timeoutErr = new ApiClientError(
            'The request timed out while waiting for MediBot AI. Please retry.',
            { code: 'timeout', isRetryable: true }
          );
          if (attempt < maxRetries) {
            lastError = timeoutErr;
            continue;
          }
          throw timeoutErr;
        }
        throw new ApiClientError('Generation stopped.', {
          code: 'aborted',
          isRetryable: false,
          isAborted: true,
        });
      }

      const networkErr = new ApiClientError(
        'Cannot reach the MediBot AI backend server. Please verify the server is running and accessible.',
        { code: 'network_error', isRetryable: true }
      );
      if (attempt < maxRetries) {
        lastError = networkErr;
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        continue;
      }
      throw networkErr;
    } finally {
      cleanup();
    }
  }

  throw (
    lastError ??
    new ApiClientError('Unable to complete the request.', {
      code: 'unknown_error',
      isRetryable: true,
    })
  );
}

export async function fetchHealth(
  signal?: AbortSignal
): Promise<HealthApiResponse> {
  return requestJson<HealthApiResponse>('/api/health', {
    method: 'GET',
    timeoutMs: DEFAULT_HEALTH_TIMEOUT_MS,
    signal,
    retries: 1,
  });
}

export async function fetchPublicConfig(
  signal?: AbortSignal
): Promise<PublicConfigApiResponse> {
  return requestJson<PublicConfigApiResponse>('/api/config', {
    method: 'GET',
    timeoutMs: DEFAULT_HEALTH_TIMEOUT_MS,
    signal,
    retries: 1,
  });
}

export async function sendChatMessage(
  payload: ChatApiRequest,
  signal?: AbortSignal
): Promise<ChatApiResponse> {
  return requestJson<ChatApiResponse>('/api/chat', {
    method: 'POST',
    body: payload,
    timeoutMs: DEFAULT_CHAT_TIMEOUT_MS,
    signal,
    retries: 0,
  });
}
