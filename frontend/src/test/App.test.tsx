import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import {
  CONVERSATIONS_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from '../services/storage';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createHealthMock(aiConfigured = true) {
  return {
    status: 'ok',
    service: 'MediBot AI',
    version: '1.0.0',
    ai_configured: aiConfigured,
    timestamp: '2026-12-08T10:00:00Z',
  };
}

function createConfigMock(aiConfigured = true) {
  return {
    app_name: 'MediBot AI',
    tagline: 'Your Intelligent Medical Assistant',
    version: '1.0.0',
    ai_configured: aiConfigured,
    model: 'gemini-2.5-flash',
    max_message_length: 4000,
    max_history_messages: 16,
    rate_limit_requests: 20,
    rate_limit_window_seconds: 60,
    disclaimer:
      'MediBot AI provides educational information only, not medical diagnoses.',
  };
}

describe('MediBot AI Frontend', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = '#/';
    vi.restoreAllMocks();
  });

  it('renders welcome screen, suggested categories, and composer', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/health')) {
        return jsonResponse(createHealthMock(true));
      }
      if (url.endsWith('/api/config')) {
        return jsonResponse(createConfigMock(true));
      }
      return jsonResponse({}, 404);
    });

    render(<App />);

    expect(
      screen.getByRole('heading', { name: /how can i help you today\?/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /ask me anything about health, medicine, symptoms, or general wellness\./i
      )
    ).toBeInTheDocument();

    for (const title of [
      'Understanding Symptoms',
      'Medicine Information',
      'Nutrition & Wellness',
      'First Aid Guidance',
      'Diseases & Conditions',
      'Human Anatomy',
    ]) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }

    expect(
      screen.getByPlaceholderText(/ask medibot anything about your health\.\.\./i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('AI Service Online')).toBeInTheDocument();
    });
  });

  it('switches themes and persists preference in localStorage', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(createHealthMock(true))
    );
    const user = userEvent.setup();

    const { unmount } = render(<App />);

    const darkButton = screen.getByRole('button', { name: 'Dark theme' });
    await user.click(darkButton);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    unmount();

    render(<App />);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Light theme' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('inserts suggested prompt, shows loading state, renders Markdown AI response, and saves history', async () => {
    let resolveChat!: (res: Response) => void;
    const chatPromise = new Promise<Response>((resolve) => {
      resolveChat = resolve;
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/health')) {
        return jsonResponse(createHealthMock(true));
      }
      if (url.endsWith('/api/config')) {
        return jsonResponse(createConfigMock(true));
      }
      if (url.endsWith('/api/chat')) {
        return chatPromise;
      }
      return jsonResponse({}, 404);
    });

    const user = userEvent.setup();
    render(<App />);

    // Click Nutrition & Wellness card to populate composer
    await user.click(
      screen.getByRole('button', { name: /nutrition & wellness/i })
    );
    const textarea = screen.getByPlaceholderText(
      /ask medibot anything about your health\.\.\./i
    ) as HTMLTextAreaElement;
    expect(textarea.value).toMatch(/vitamin D/i);

    await user.click(screen.getByRole('button', { name: /send message/i }));

    // Loading state displayed immediately while API is pending
    expect(
      screen.getByRole('status', {
        name: /medibot ai is preparing a response/i,
      })
    ).toBeInTheDocument();

    resolveChat(
      jsonResponse({
        conversation_id: 'conv_test',
        response:
          '## Overview\n**Vitamin D** supports calcium absorption and bone health.',
        timestamp: '2026-12-08T10:05:00Z',
        model: 'gemini-2.5-flash',
        safety: {
          is_emergency: false,
          urgency_level: 'normal',
          category: null,
          precautionary_notice: null,
          emergency_numbers: [],
          source: 'ai',
        },
      })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/supports calcium absorption and bone health\./i)
      ).toBeInTheDocument();
    });

    // Stored in localStorage
    const savedRaw = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    expect(savedRaw).toBeTruthy();
    expect(savedRaw).toContain('calcium absorption');
  });

  it('displays honest error state when backend fails and retries cleanly', async () => {
    let chatAttempts = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/health')) {
        return jsonResponse(createHealthMock(true));
      }
      if (url.endsWith('/api/config')) {
        return jsonResponse(createConfigMock(true));
      }
      if (url.endsWith('/api/chat')) {
        chatAttempts += 1;
        if (chatAttempts === 1) {
          return jsonResponse(
            {
              error: 'ai_unavailable',
              message: 'Gemini temporarily unreachable.',
            },
            502
          );
        }
        return jsonResponse({
          conversation_id: 'conv_retry',
          response: 'Recovered response about hydration.',
          timestamp: '2026-12-08T10:06:00Z',
          model: 'gemini-2.5-flash',
          safety: {
            is_emergency: false,
            urgency_level: 'normal',
            category: null,
            precautionary_notice: null,
            emergency_numbers: [],
            source: 'ai',
          },
        });
      }
      return jsonResponse({}, 404);
    });

    const user = userEvent.setup();
    render(<App />);

    const textarea = screen.getByPlaceholderText(
      /ask medibot anything about your health\.\.\./i
    );
    await user.type(textarea, 'Why is hydration important?');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(
        screen.getByText(/gemini temporarily unreachable\./i)
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/recovered response about hydration\./i)
      ).toBeInTheDocument();
    });
  });

  it('creates, switches, searches, persists, and clears conversations', async () => {
    let replyIndex = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/health')) {
        return jsonResponse(createHealthMock(true));
      }
      if (url.endsWith('/api/config')) {
        return jsonResponse(createConfigMock(true));
      }
      if (url.endsWith('/api/chat')) {
        replyIndex += 1;
        return jsonResponse({
          conversation_id: `conv_${replyIndex}`,
          response:
            replyIndex === 1
              ? 'Reply about migraines.'
              : 'Reply about iron foods.',
          timestamp: '2026-12-08T10:07:00Z',
          model: 'gemini-2.5-flash',
          safety: {
            is_emergency: false,
            urgency_level: 'normal',
            category: null,
            precautionary_notice: null,
            emergency_numbers: [],
            source: 'ai',
          },
        });
      }
      return jsonResponse({}, 404);
    });

    const user = userEvent.setup();
    const { unmount } = render(<App />);

    const textarea = screen.getByPlaceholderText(
      /ask medibot anything about your health\.\.\./i
    );
    await user.type(textarea, 'What causes migraines?');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.getByText('Reply about migraines.')).toBeInTheDocument();
    });

    // Start a second conversation
    await user.click(screen.getByRole('button', { name: /new chat/i }));
    expect(
      screen.getByRole('heading', { name: /how can i help you today\?/i })
    ).toBeInTheDocument();

    await user.type(
      screen.getByPlaceholderText(/ask medibot anything about your health\.\.\./i),
      'Which foods contain iron?'
    );
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.getByText('Reply about iron foods.')).toBeInTheDocument();
    });

    // Switch back to first conversation in sidebar
    const sidebar = screen.getByRole('complementary', {
      name: /primary sidebar/i,
    });
    await user.click(
      within(sidebar).getByText(/what causes migraines/i)
    );
    expect(screen.getByText('Reply about migraines.')).toBeInTheDocument();

    // Verify persistence across remount
    unmount();
    render(<App />);
    expect(screen.getByText('Reply about migraines.')).toBeInTheDocument();

    // Clear all history with confirmation modal
    await user.click(screen.getByRole('button', { name: /clear all history/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: /clear all history/i })
    );

    expect(
      screen.getByRole('heading', { name: /how can i help you today\?/i })
    ).toBeInTheDocument();
    expect(window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY)).toBe('[]');
  });

  it('renders emergency alert banner and stops in-flight generation on request', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith('/api/health')) {
        return jsonResponse(createHealthMock(true));
      }
      if (url.endsWith('/api/config')) {
        return jsonResponse(createConfigMock(true));
      }
      if (url.endsWith('/api/chat')) {
        const body = JSON.parse(String(init?.body ?? '{}'));
        if (String(body.message).includes('chest pain')) {
          return jsonResponse({
            conversation_id: 'conv_emerg',
            response: 'Call **112** immediately for severe chest pain.',
            timestamp: '2026-12-08T10:08:00Z',
            model: null,
            safety: {
              is_emergency: true,
              urgency_level: 'emergency',
              category: 'chest_pain',
              precautionary_notice:
                'Precautionary Emergency Alert: Seek immediate emergency care.',
              emergency_numbers: [
                {
                  region: 'India',
                  number: '112',
                  description: 'National Emergency Helpline',
                },
              ],
              source: 'safety_override',
            },
          });
        }
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'));
          });
        });
      }
      return jsonResponse({}, 404);
    });

    const user = userEvent.setup();
    render(<App />);

    const textarea = screen.getByPlaceholderText(
      /ask medibot anything about your health\.\.\./i
    );
    await user.type(textarea, 'Explain sleep hygiene');
    await user.keyboard('{Enter}');

    const stopBtn = await screen.findByRole('button', {
      name: /stop generation/i,
    });
    await user.click(stopBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/response generation was stopped\./i)
      ).toBeInTheDocument();
    });

    await user.type(
      screen.getByPlaceholderText(/ask medibot anything about your health\.\.\./i),
      'I have severe chest pain'
    );
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(
        screen.getByText(
          /precautionary emergency alert: seek immediate emergency care\./i
        )
      ).toBeInTheDocument();
      expect(screen.getAllByText(/112/).length).toBeGreaterThanOrEqual(1);
    });
  });

  it('opens About and Settings modals and filters conversations by search', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/health')) {
        return jsonResponse(createHealthMock(false));
      }
      if (url.endsWith('/api/config')) {
        return jsonResponse(createConfigMock(false));
      }
      return jsonResponse({}, 404);
    });

    window.localStorage.setItem(
      CONVERSATIONS_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'conv_1',
          title: 'Vitamin D Guide',
          createdAt: '2026-12-08T09:00:00Z',
          updatedAt: '2026-12-08T09:00:00Z',
          messages: [
            {
              id: 'm1',
              role: 'user',
              content: 'Tell me about vitamin D',
              timestamp: '2026-12-08T09:00:00Z',
            },
          ],
        },
        {
          id: 'conv_2',
          title: 'Knee Sprain Care',
          createdAt: '2026-12-08T08:00:00Z',
          updatedAt: '2026-12-08T08:00:00Z',
          messages: [
            {
              id: 'm2',
              role: 'user',
              content: 'First aid for mild knee sprain',
              timestamp: '2026-12-08T08:00:00Z',
            },
          ],
        },
      ])
    );

    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByText(/gemini_api_key is not configured yet/i)
      ).toBeInTheDocument();
    });

    const sidebar = screen.getByRole('complementary', {
      name: /primary sidebar/i,
    });
    const searchInput = screen.getByLabelText(/search conversations/i);
    await user.type(searchInput, 'Knee');
    expect(within(sidebar).getByText('Knee Sprain Care')).toBeInTheDocument();
    expect(
      within(sidebar).queryByText('Vitamin D Guide')
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /disclaimer/i }));
    expect(
      await screen.findByRole('heading', { name: /about medibot ai/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /got it/i }));

    await user.click(screen.getByRole('button', { name: /^settings$/i }));
    expect(
      await screen.findByRole('heading', { name: /^settings$/i })
    ).toBeInTheDocument();
  });
});
