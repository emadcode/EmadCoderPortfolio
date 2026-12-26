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
  // Optional 5-platform Social Reach API credentials & manual overrides (strictly server-side)
  YOUTUBE_CHANNEL_ID?: string;
  YOUTUBE_CHANNEL_URL?: string;
  INSTAGRAM_ACCESS_TOKEN?: string;
  INSTAGRAM_USER_ID?: string;
  FACEBOOK_ACCESS_TOKEN?: string;
  FACEBOOK_PAGE_ID?: string;
  FACEBOOK_PAGE_URL?: string;
  LINKEDIN_ACCESS_TOKEN?: string;
  LINKEDIN_PERSON_URN?: string;
  SOCIAL_REACH_MANUAL_JSON?: string;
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
