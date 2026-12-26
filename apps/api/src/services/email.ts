import type { EnvBindings } from '../types.js';

export interface EmailSendResult {
  status: 'sent' | 'not_configured' | 'failed';
  detail?: string;
}

export async function sendOwnerNotificationEmail(
  env: EnvBindings,
  params: {
    subject: string;
    html: string;
    replyTo?: string;
  },
): Promise<EmailSendResult> {
  if (!env.RESEND_API_KEY) {
    return {
      status: 'not_configured',
      detail: 'Email provider (RESEND_API_KEY) is not configured; submission saved in database.',
    };
  }

  const to = env.CONTACT_RECIPIENT_EMAIL || 'emad.abdelhalim.dev@gmail.com';
  const from = env.CONTACT_FROM_EMAIL || 'Portfolio System <onboarding@resend.dev>';

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: params.subject,
        html: params.html,
        ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    });

    if (!res.ok) {
      const text = await res.text();
      return { status: 'failed', detail: `Resend API error ${res.status}: ${text.slice(0, 200)}` };
    }
    return { status: 'sent' };
  } catch (err) {
    return {
      status: 'failed',
      detail: err instanceof Error ? err.message : 'Email delivery error',
    };
  }
}
