import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Copy, Mail, MessageSquare, Send } from 'lucide-react';
import { useState } from 'react';
import { BezelPanel } from '../components/BezelPanel.js';
import { SplitHeading } from '../components/SplitHeading.js';
import { apiFetch, hasLiveBackend } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

const EMAIL = 'emad.abdelhalim.dev@gmail.com';

export function ContactPage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    inquiryType: 'general',
    subject: '',
    message: '',
    consent: false,
  });
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const isStaticMode = !hasLiveBackend();

  const buildDirectBody = () =>
    [
      `Name: ${form.name}`,
      `Email: ${form.email}`,
      form.phone ? `Phone: ${form.phone}` : '',
      `Topic: ${form.inquiryType}`,
      '',
      form.message,
    ]
      .filter(Boolean)
      .join('\n');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (new FormData(e.currentTarget as HTMLFormElement).get("contact_trap")) return;
    if (!form.consent || submitting) return;
    if (isStaticMode) {
      const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
      if (action === 'whatsapp') {
        const message = [form.subject, form.message].filter(Boolean).join('\n\n');
        window.open('https://wa.me/201028835231?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
        return;
      }
      const subject = encodeURIComponent(form.subject || `Portfolio inquiry (${form.inquiryType})`);
      const body = encodeURIComponent(buildDirectBody());
      window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
      setStatus({
        kind: 'ok',
        text: isAr
          ? 'أكمل الإرسال في تطبيق البريد. إذا لم يفتح، انسخ العنوان أعلاه.'
          : 'Finish sending in your email app. If it did not open, copy the address above.',
      });
      return;
    }

    setSubmitting(true);
    setStatus(null);
    try {
      const res = await apiFetch<{ ok: boolean; id: string; emailDeliveryStatus: string }>(
        '/api/v1/contact',
        {
          method: 'POST',
          body: JSON.stringify({ ...form, locale: language, contact_trap: new FormData(e.currentTarget as HTMLFormElement).get("contact_trap") }),
        },
      );
      setStatus({
        kind: 'ok',
        text:
          res.emailDeliveryStatus === 'sent'
            ? isAr
              ? 'تم استلام رسالتك وإرسال إشعار بالبريد الإلكتروني بنجاح.'
              : 'Message received and notification email delivered.'
            : isAr
              ? `تم حفظ رسالتك في قاعدة البيانات (${res.id}). ملاحظة: مزود البريد الإلكتروني غير مُعد في هذه البيئة.`
              : `Message saved in database (${res.id}). Note: transactional email provider is not configured in this environment.`,
      });
      setForm((f) => ({ ...f, subject: '', message: '' }));
    } catch (err) {
      setStatus({
        kind: 'error',
        text:
          err instanceof Error
            ? `${err.message} ${isAr ? 'مسودتك ما زالت محفوظة.' : 'Your draft is safe.'}`
            : isAr
              ? 'تعذر إرسال الرسالة. مسودتك ما زالت محفوظة.'
              : 'Failed to send message. Your draft is safe.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-20">
      <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
        {/* Asymmetric Editorial Sign-Off */}
        <div className="space-y-8 lg:col-span-5">
          <SplitHeading
            as="h1"
            trigger="mount"
            className="font-display text-4xl font-bold leading-[0.98] tracking-[-0.035em] sm:text-5xl lg:text-6xl"
          >
            {isAr ? 'خلينا نبني حاجة صح.' : "Let's build something solid."}
          </SplitHeading>

          <p className="max-w-md text-base leading-relaxed text-[var(--text-secondary)]">
            {isAr
              ? 'متاح لاستفسارات تطوير المواقع، بوتات تيليجرام، تشخيص أعطال اللابتوب والكمبيوتر، وتجميع الأجهزة الاحترافية.'
              : 'Reach out for website development, Telegram bots, laptop troubleshooting, custom PC builds, or technical support. I read every message.'}
          </p>

          <div className="space-y-5 border-t border-[var(--hairline)] pt-7">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`mailto:${EMAIL}`}
                className="inline-flex min-h-11 items-center gap-2 font-display text-lg font-semibold text-[var(--text-primary)] underline decoration-[var(--accent)] underline-offset-8 transition hover:text-[var(--accent-text)] sm:text-xl"
              >
                <Mail className="h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                <bdi dir="ltr" className="break-all">{EMAIL}</bdi>
              </a>
              <button
                type="button"
                onClick={copyEmail}
                aria-label={isAr ? 'نسخ البريد الإلكتروني' : 'Copy email address'}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--hairline)] text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              </button>
              {copied && (
                <span role="status" className="font-mono-tech text-xs text-emerald-500">
                  {isAr ? 'تم النسخ' : 'Copied'}
                </span>
              )}
            </div>

            <ul className="flex flex-wrap gap-x-6 gap-y-2 font-mono-tech text-xs text-[var(--text-muted)]">
              <li>
                <a
                  href="https://github.com/emadcode"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-1 transition hover:text-[var(--accent-text)]"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/in/emad-abdel-halim-"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-1 transition hover:text-[var(--accent-text)]"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://wa.me/201028835231"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 transition hover:text-[var(--accent-text)]"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <bdi dir="ltr">WhatsApp (+20 102 883 5231)</bdi>
                </a>
              </li>
            </ul>

            <p className="font-mono-tech text-xs text-[var(--text-muted)]">
              {isAr ? 'القاهرة، مصر · متاح عن بُعد ومباشرة' : 'Cairo, Egypt · Available remotely & locally'}
            </p>
          </div>
        </div>

        {/* Double-Bezel Accessible Contact Form */}
        <BezelPanel className="lg:col-span-7" coreClassName="p-6 sm:p-8">
          <form onSubmit={handleSubmit} aria-busy={submitting} className="min-w-0 space-y-5">
            <input hidden aria-hidden="true" tabIndex={-1} name="contact_trap" autoComplete="off" />
            <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="text-sm underline">{isAr?'كيف نستخدم بياناتك؟':'How we use your information'}</Link>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="cf-name" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {isAr ? 'الاسم' : 'Name'}
                </label>
                <input
                  id="cf-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={isAr ? 'اسمك الكامل' : 'Your name'}
                  className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cf-email" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {isAr ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <input
                  id="cf-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="cf-phone" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {isAr ? 'رقم الهاتف (اختياري)' : 'Phone (optional)'}
                </label>
                <input
                  id="cf-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+20 100 000 0000"
                  className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cf-type" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {isAr ? 'نوع الاستفسار' : 'Inquiry Type'}
                </label>
                <select
                  id="cf-type"
                  name="inquiryType"
                  value={form.inquiryType}
                  onChange={(e) => setForm({ ...form, inquiryType: e.target.value })}
                  className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                >
                  <option value="general">{isAr ? 'استفسار عام' : 'General Inquiry'}</option>
                  <option value="website_development">{isAr ? 'تطوير موقع' : 'Website Development'}</option>
                  <option value="laptop_troubleshooting">{isAr ? 'صيانة لابتوب' : 'Laptop Troubleshooting'}</option>
                  <option value="computer_repair">{isAr ? 'صيانة كمبيوتر' : 'Computer Repair'}</option>
                  <option value="custom_pc_build">{isAr ? 'تجميع PC مخصص' : 'Custom PC Build'}</option>
                  <option value="technical_support">{isAr ? 'دعم فني' : 'Technical Support'}</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cf-subject" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                {isAr ? 'الموضوع' : 'Subject'}
              </label>
              <input
                id="cf-subject"
                name="subject"
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder={isAr ? 'عنوان الرسالة' : 'What is this about?'}
                className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cf-message" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                {isAr ? 'الرسالة' : 'Message'}
              </label>
              <textarea
                id="cf-message"
                name="message"
                rows={5}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder={isAr ? 'اكتب رسالتك هنا...' : 'Tell me what you are building or troubleshooting...'}
                className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={form.consent}
                onChange={(e) => setForm({ ...form, consent: e.target.checked })}
                required
                className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
              />
              <span>
                {isStaticMode ? (isAr ? 'أوافق على مشاركة الرسالة مع التطبيق الذي أختاره.' : 'I agree to share my message with the app I choose.') : isAr
                  ? 'أوافق على تخزين استفساري حتى يتمكن عماد من الرد.'
                  : 'I consent to storing this inquiry so Emad can respond.'}
              </span>
            </label>

            <div className="space-y-3">
              {isStaticMode && (
                <p className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)]/70 px-3 py-2 text-xs text-[var(--text-secondary)]">
                  {isAr
                    ? 'يفتح البريد مسودة ببياناتك. واتساب يستقبل العنوان والرسالة فقط. لا تكتب كلمات مرور أو بيانات دفع.'
                    : 'Email includes your contact details. WhatsApp receives only the subject and message. Leave out passwords and payment details.'}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={submitting || !form.consent}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--accent)] px-7 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
                >
                  <span>
                    {submitting
                      ? isAr ? 'جاري الإرسال...' : 'Sending...'
                      : isStaticMode
                        ? isAr ? 'إرسال عبر البريد' : 'Send via Email'
                        : isAr ? 'إرسال الرسالة' : 'Send Message'}
                  </span>
                  {!submitting && <Send className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />}
                </button>
                {isStaticMode && (
                  <button type="submit" value="whatsapp" disabled={!form.consent || submitting}
                    className="disabled:opacity-50 inline-flex min-h-12 items-center gap-2 rounded-full border border-[var(--hairline-strong)] px-5 text-sm font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </button>
                )}
                <p
                  role="status"
                  aria-live="polite"
                  className={`flex-1 text-sm ${
                    status?.kind === 'error' ? 'text-red-400' : 'text-[var(--accent-text)]'
                  }`}
                >
                  {status?.text}
                </p>
              </div>
            </div>
          </form>
        </BezelPanel>
      </div>
    </div>
  );
}
