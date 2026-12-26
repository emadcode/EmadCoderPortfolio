export interface EnvBindings {
  DB: D1Database;
  MEDIA_BUCKET?: R2Bucket;
  CACHE_KV?: KVNamespace;
  ENVIRONMENT?: string;
  ALLOWED_ORIGINS?: string;
  SESSION_SECRET?: string;
  ADMIN_BOOTSTRAP_EMAIL?: string;
  ADMIN_BOOTSTRAP_PASSWORD?: string;
  GITHUB_USERNAME?: string;
  GITHUB_TOKEN?: string;
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  CONTACT_RECIPIENT_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
  AI_PROVIDER?: string;
  AI_API_KEY?: string;
  AI_MODEL?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  OPENAI_REALTIME_MODEL?: string;
  GEMINI_API_KEY?: string;
  GEMINI_LIVE_MODEL?: string;
  YOUTUBE_API_KEY?: string;
  // ElevenLabs secrets (strictly server-side via `npx wrangler secret put`)
  ELEVENLABS_API_KEY?: string;
  ELEVENLABS_AGENT_ID?: string;
  ELEVENLABS_VOICE_ID?: string;
  ELEVENLABS_MODEL_ID?: string;
  // Authorized Amazon Egypt pricing API secrets (strictly server-side)
  AMAZON_EG_PROVIDER?: string;
  AMAZON_EG_API_KEY?: string;
  AMAZON_EG_PARTNER_TAG?: string;
  AMAZON_EG_ACCESS_KEY?: string;
  AMAZON_EG_SECRET_KEY?: string;
}

export interface AppVariables {
  requestId: string;
  adminUser?: {
    id: string;
    email: string;
    displayName: string;
    role: string;
    csrfToken: string;
  };
}
