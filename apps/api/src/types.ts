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
  YOUTUBE_API_KEY?: string;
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
