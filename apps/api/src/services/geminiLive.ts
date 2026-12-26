import type { EnvBindings } from '../types.js';

export const DEFAULT_GEMINI_LIVE_MODEL = 'models/gemini-live-1';
export const GEMINI_LIVE_WS_URL =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained';

export function isGeminiLiveConfigured(env: EnvBindings): boolean {
  return Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 10);
}

export async function createGeminiLiveEphemeralSession(
  env: EnvBindings,
  input: { voiceName?: string; language?: string } = {},
): Promise<
  | {
      ok: true;
      token: string;
      expiresAt: string;
      model: string;
      voiceName: string;
      wsUrl: string;
    }
  | { ok: false; status: 502 | 503; error: string; message: string }
> {
  if (!isGeminiLiveConfigured(env)) {
    return {
      ok: false,
      status: 503,
      error: 'GEMINI_NOT_CONFIGURED',
      message:
        'Configure GEMINI_API_KEY via `npx wrangler secret put GEMINI_API_KEY` to enable real-time Gemini Live voice.',
    };
  }

  const model = (env.GEMINI_LIVE_MODEL || DEFAULT_GEMINI_LIVE_MODEL).trim();
  const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede']);
  const voiceName = input.voiceName && allowedVoices.has(input.voiceName) ? input.voiceName : 'Charon';
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens', {
      method: 'POST',
      headers: {
        'x-goog-api-key': env.GEMINI_API_KEY!.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        uses: 1,
        expireTime: expiresAt,
        bidiGenerateContentSetup: {
          model,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        },
      }),
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    });

    if (!res.ok) {
      return {
        ok: false,
        status: 502,
        error: 'GEMINI_UPSTREAM_ERROR',
        message: `Failed to mint Gemini Live ephemeral token (HTTP ${res.status}).`,
      };
    }

    const data = (await res.json()) as { name?: string; token?: string };
    const token = data.name || data.token || '';
    if (!token) {
      return {
        ok: false,
        status: 502,
        error: 'GEMINI_EMPTY_TOKEN',
        message: 'Gemini Live returned an empty ephemeral token.',
      };
    }

    return {
      ok: true,
      token,
      expiresAt,
      model,
      voiceName,
      wsUrl: GEMINI_LIVE_WS_URL,
    };
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'GEMINI_UNREACHABLE',
      message: 'Could not reach Google Gemini Live API.',
    };
  }
}

export async function testGeminiLiveConnection(env: EnvBindings): Promise<{
  ok: boolean;
  configured: boolean;
  model: string;
  message: string;
}> {
  const model = (env.GEMINI_LIVE_MODEL || DEFAULT_GEMINI_LIVE_MODEL).trim();
  if (!isGeminiLiveConfigured(env)) {
    return {
      ok: false,
      configured: false,
      model,
      message:
        'GEMINI_API_KEY is not configured. Add it via `npx wrangler secret put GEMINI_API_KEY`.',
    };
  }
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
      headers: { 'x-goog-api-key': env.GEMINI_API_KEY!.trim() },
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    });
    if (!res.ok) {
      return {
        ok: false,
        configured: true,
        model,
        message: `Gemini API responded with HTTP ${res.status}. Verify key permissions and quota.`,
      };
    }
    return {
      ok: true,
      configured: true,
      model,
      message: 'Gemini Live API key is valid and reachable.',
    };
  } catch {
    return {
      ok: false,
      configured: true,
      model,
      message: 'Could not reach generativelanguage.googleapis.com.',
    };
  }
}
