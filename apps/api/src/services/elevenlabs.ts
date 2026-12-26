import {
  CURATED_ELEVENLABS_VOICES,
  type EcoVoiceStudioConfig,
  type ElevenLabsModelId,
} from '@emadcoder/shared';
import type { EnvBindings } from '../types.js';

export interface ElevenLabsDailyUsage {
  date: string;
  charactersUsed: number;
  requestsCount: number;
  dailyCharLimit: number;
  remainingChars: number;
}

const DEFAULT_STUDIO: EcoVoiceStudioConfig = {
  assistantName: 'E.C.O',
  voiceId: 'pNInz6obpgDQGcFmaJgB', // Adam — calm, clear multilingual premade voice
  modelId: 'eleven_flash_v2_5',
  stability: 0.45,
  similarityBoost: 0.78,
  style: 0.2,
  speed: 1.0,
  defaultLanguage: 'auto',
  personalityPrompt:
    'Calm, intelligent, concise personal portfolio guide. Speak naturally in Egyptian Arabic or English. Never invent facts, prices, or private data.',
  welcomeEn:
    "E.C.O online. Ask about Emad's hardware experience, public projects, or compatible PC builds.",
  welcomeAr:
    'أهلاً بك، أنا E.C.O. اسألني عن خبرة عماد في الهاردوير، مشاريعه، أو تجميعات الكمبيوتر.',
  dailyCharLimit: 15000,
  idleTimeoutSec: 120,
  enabled: true,
  portraitColorPreset: 'electric-blue',
  portraitDefaultMode: 'hybrid',
};

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isElevenLabsConfigured(env: EnvBindings): boolean {
  return Boolean(env.ELEVENLABS_API_KEY && env.ELEVENLABS_API_KEY.trim().length > 8);
}

export function isElevenLabsAgentConfigured(env: EnvBindings): boolean {
  return isElevenLabsConfigured(env) && Boolean(env.ELEVENLABS_AGENT_ID && env.ELEVENLABS_AGENT_ID.trim().length > 3);
}

export async function getVoiceStudioConfig(
  db: D1Database,
  env: EnvBindings,
): Promise<EcoVoiceStudioConfig> {
  try {
    const row = await db
      .prepare('SELECT * FROM eco_voice_studio WHERE id = ?')
      .bind('default')
      .first<Record<string, unknown>>();
    if (row) {
      return {
        assistantName: String(row.assistant_name || DEFAULT_STUDIO.assistantName),
        voiceId: String(row.voice_id || env.ELEVENLABS_VOICE_ID || DEFAULT_STUDIO.voiceId),
        modelId: (String(row.model_id || env.ELEVENLABS_MODEL_ID || DEFAULT_STUDIO.modelId) as ElevenLabsModelId),
        stability: Number(row.stability ?? DEFAULT_STUDIO.stability),
        similarityBoost: Number(row.similarity_boost ?? DEFAULT_STUDIO.similarityBoost),
        style: Number(row.style ?? DEFAULT_STUDIO.style),
        speed: Number(row.speed ?? DEFAULT_STUDIO.speed),
        defaultLanguage: (String(row.default_language || 'auto') as EcoVoiceStudioConfig['defaultLanguage']),
        personalityPrompt: String(row.personality_prompt || DEFAULT_STUDIO.personalityPrompt),
        welcomeEn: String(row.welcome_en || DEFAULT_STUDIO.welcomeEn),
        welcomeAr: String(row.welcome_ar || DEFAULT_STUDIO.welcomeAr),
        dailyCharLimit: Number(row.daily_char_limit ?? DEFAULT_STUDIO.dailyCharLimit),
        idleTimeoutSec: Number(row.idle_timeout_sec ?? DEFAULT_STUDIO.idleTimeoutSec),
        enabled: Boolean(row.enabled ?? 1),
        portraitColorPreset: String(row.portrait_color_preset || 'electric-blue') as EcoVoiceStudioConfig['portraitColorPreset'],
        portraitDefaultMode: String(row.portrait_default_mode || 'hybrid') as EcoVoiceStudioConfig['portraitDefaultMode'],
      };
    }
  } catch {
    // Migration 0004 not applied in older test DB
  }
  return {
    ...DEFAULT_STUDIO,
    voiceId: env.ELEVENLABS_VOICE_ID || DEFAULT_STUDIO.voiceId,
    modelId: (env.ELEVENLABS_MODEL_ID as ElevenLabsModelId) || DEFAULT_STUDIO.modelId,
  };
}

export async function getDailyUsage(
  db: D1Database,
  dailyCharLimit: number,
): Promise<ElevenLabsDailyUsage> {
  const date = todayKey();
  try {
    const row = await db
      .prepare('SELECT characters_used, requests_count FROM eco_usage_daily WHERE usage_date = ?')
      .bind(date)
      .first<{ characters_used: number; requests_count: number }>();
    const used = row?.characters_used ?? 0;
    const reqs = row?.requests_count ?? 0;
    return {
      date,
      charactersUsed: used,
      requestsCount: reqs,
      dailyCharLimit,
      remainingChars: Math.max(0, dailyCharLimit - used),
    };
  } catch {
    return { date, charactersUsed: 0, requestsCount: 0, dailyCharLimit, remainingChars: dailyCharLimit };
  }
}

async function recordUsage(db: D1Database, chars: number): Promise<void> {
  const date = todayKey();
  try {
    await db
      .prepare(
        `INSERT INTO eco_usage_daily (usage_date, characters_used, requests_count, updated_at)
         VALUES (?, ?, 1, datetime('now'))
         ON CONFLICT(usage_date) DO UPDATE SET
           characters_used = characters_used + excluded.characters_used,
           requests_count = requests_count + 1,
           updated_at = datetime('now')`,
      )
      .bind(date, chars)
      .run();
  } catch {
    // ignore if table absent
  }
}

export async function listElevenLabsVoices(env: EnvBindings) {
  const curated = CURATED_ELEVENLABS_VOICES.map((v) => ({ ...v, source: 'curated' as const }));
  if (!isElevenLabsConfigured(env)) {
    return { configured: false, voices: curated };
  }
  try {
    const res = await fetch('https://api.elevenlabs.io/v1/voices', {
      headers: { 'xi-api-key': env.ELEVENLABS_API_KEY! },
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    });
    if (!res.ok) return { configured: true, voices: curated, upstreamError: `HTTP ${res.status}` };
    const json = (await res.json()) as {
      voices?: Array<{ voice_id: string; name: string; category?: string; preview_url?: string; labels?: Record<string, string> }>;
    };
    const accountVoices = (json.voices ?? []).slice(0, 40).map((v) => ({
      id: v.voice_id,
      name: v.name,
      category: v.category || 'account',
      language: v.labels?.language || 'multilingual',
      gender: v.labels?.gender || 'neutral',
      accent: v.labels?.accent || '',
      descriptionEn: v.labels?.description || v.name,
      descriptionAr: v.name,
      previewUrl: v.preview_url || '',
      source: 'account' as const,
    }));
    return { configured: true, voices: [...accountVoices, ...curated.filter((c) => !accountVoices.some((a) => a.id === c.id))] };
  } catch {
    return { configured: true, voices: curated, upstreamError: 'NETWORK_ERROR' };
  }
}

export async function testElevenLabsConnection(env: EnvBindings) {
  if (!isElevenLabsConfigured(env)) {
    return {
      ok: false,
      configured: false,
      error: 'ELEVENLABS_NOT_CONFIGURED',
      message: 'ELEVENLABS_API_KEY secret is not configured. Run: npx wrangler secret put ELEVENLABS_API_KEY',
    };
  }
  const started = Date.now();
  try {
    const res = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
      headers: { 'xi-api-key': env.ELEVENLABS_API_KEY! },
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    });
    const latencyMs = Date.now() - started;
    if (!res.ok) {
      return {
        ok: false,
        configured: true,
        latencyMs,
        error: `HTTP_${res.status}`,
        message: 'ElevenLabs rejected the request. Verify API key permissions and status.',
      };
    }
    const sub = (await res.json()) as {
      tier?: string;
      character_count?: number;
      character_limit?: number;
      status?: string;
    };
    const used = sub.character_count ?? 0;
    const limit = sub.character_limit ?? 0;
    return {
      ok: true,
      configured: true,
      latencyMs,
      tier: sub.tier || 'unknown',
      status: sub.status || 'active',
      characterCount: used,
      characterLimit: limit,
      remainingCharacters: Math.max(0, limit - used),
      agentConfigured: isElevenLabsAgentConfigured(env),
    };
  } catch {
    return {
      ok: false,
      configured: true,
      latencyMs: Date.now() - started,
      error: 'NETWORK_ERROR',
      message: 'Could not reach api.elevenlabs.io.',
    };
  }
}

export async function getElevenLabsSignedUrl(env: EnvBindings) {
  if (!isElevenLabsConfigured(env)) {
    return {
      ok: false as const,
      status: 503 as const,
      error: 'ELEVENLABS_NOT_CONFIGURED',
      message: 'ELEVENLABS_API_KEY is not configured in backend secrets.',
    };
  }
  if (!isElevenLabsAgentConfigured(env)) {
    return {
      ok: false as const,
      status: 503 as const,
      error: 'ELEVENLABS_AGENT_NOT_CONFIGURED',
      message: 'ELEVENLABS_AGENT_ID is not configured. Using streaming TTS endpoint /api/v1/assistant/speak instead.',
    };
  }
  try {
    const url = `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(env.ELEVENLABS_AGENT_ID!)}`;
    const res = await fetch(url, {
      headers: { 'xi-api-key': env.ELEVENLABS_API_KEY! },
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    });
    if (!res.ok) {
      return {
        ok: false as const,
        status: 502 as const,
        error: 'UPSTREAM_ERROR',
        message: 'Failed to create ElevenLabs ConvAI signed URL.',
      };
    }
    const json = (await res.json()) as { signed_url?: string };
    if (!json.signed_url) {
      return {
        ok: false as const,
        status: 502 as const,
        error: 'INVALID_UPSTREAM_RESPONSE',
        message: 'ElevenLabs did not return a signed URL.',
      };
    }
    return { ok: true as const, signedUrl: json.signed_url };
  } catch {
    return {
      ok: false as const,
      status: 502 as const,
      error: 'NETWORK_ERROR',
      message: 'Could not reach ElevenLabs ConvAI API.',
    };
  }
}

export async function streamElevenLabsTTS(
  db: D1Database,
  env: EnvBindings,
  params: {
    text: string;
    voiceId?: string;
    modelId?: ElevenLabsModelId;
    stability?: number;
    similarityBoost?: number;
    style?: number;
    speed?: number;
  },
): Promise<Response> {
  if (!isElevenLabsConfigured(env)) {
    return Response.json(
      {
        ok: false,
        error: 'ELEVENLABS_NOT_CONFIGURED',
        message:
          'ElevenLabs voice is not configured yet. Rotate any previously exposed key and store the replacement solely via `npx wrangler secret put ELEVENLABS_API_KEY` on Cloudflare Workers.',
      },
      { status: 503 },
    );
  }

  const studio = await getVoiceStudioConfig(db, env);
  if (!studio.enabled) {
    return Response.json(
      { ok: false, error: 'ASSISTANT_DISABLED', message: 'E.C.O voice is currently paused by the owner.' },
      { status: 503 },
    );
  }

  const cleanText = params.text.replace(/\*\*/g, '').trim().slice(0, 1200);
  if (!cleanText) {
    return Response.json({ ok: false, error: 'EMPTY_TEXT', message: 'Text is required.' }, { status: 400 });
  }

  const usage = await getDailyUsage(db, studio.dailyCharLimit);
  if (usage.charactersUsed + cleanText.length > studio.dailyCharLimit) {
    return Response.json(
      {
        ok: false,
        error: 'DAILY_QUOTA_REACHED',
        message: 'Daily ElevenLabs character safety limit reached. Try again tomorrow or switch to text mode.',
        usage,
      },
      { status: 429 },
    );
  }

  const voiceId = (params.voiceId || studio.voiceId || 'pNInz6obpgDQGcFmaJgB').replace(/[^a-zA-Z0-9]/g, '');
  const modelId: ElevenLabsModelId = params.modelId || studio.modelId || 'eleven_flash_v2_5';

  // Model-supported voice_settings only (style is supported cleanly on multilingual_v2; speed supported on v2_5/v2)
  const voiceSettings: Record<string, number | boolean> = {
    stability: Math.max(0, Math.min(1, params.stability ?? studio.stability)),
    similarity_boost: Math.max(0, Math.min(1, params.similarityBoost ?? studio.similarityBoost)),
    speed: Math.max(0.7, Math.min(1.2, params.speed ?? studio.speed)),
  };
  if (modelId === 'eleven_multilingual_v2') {
    voiceSettings.style = Math.max(0, Math.min(1, params.style ?? studio.style));
    voiceSettings.use_speaker_boost = true;
  }

  try {
    const started = Date.now();
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/stream?optimize_streaming_latency=3&output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': env.ELEVENLABS_API_KEY!,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text: cleanText,
          model_id: modelId,
          voice_settings: voiceSettings,
        }),
        signal: AbortSignal.timeout(8000),
        redirect: 'error',
      },
    );

    if (!res.ok) {
      const code = res.status === 429 ? 429 : 502;
      return Response.json(
        {
          ok: false,
          error: res.status === 429 ? 'ELEVENLABS_QUOTA_EXCEEDED' : 'ELEVENLABS_UPSTREAM_ERROR',
          message:
            res.status === 429
              ? 'ElevenLabs account quota or rate limit reached.'
              : `ElevenLabs TTS failed (HTTP ${res.status}).`,
        },
        { status: code },
      );
    }

    await recordUsage(db, cleanText.length);
    return new Response(res.body, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-store',
        'X-Voice-Provider': 'elevenlabs',
        'X-Voice-Model': modelId,
        'X-Voice-Latency-Ms': String(Date.now() - started),
      },
    });
  } catch {
    return Response.json(
      { ok: false, error: 'ELEVENLABS_UNREACHABLE', message: 'Network error reaching ElevenLabs API.' },
      { status: 502 },
    );
  }
}
