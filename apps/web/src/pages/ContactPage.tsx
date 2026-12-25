import { Mail, MessageSquare } from 'lucide-react';
import { useState } from 'react';
import { apiFetch } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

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
    consent: true,
  });
  const [status, setStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await apiFetch<{ ok: boolean; id: string; emailDeliveryStatus: string }>(
        '/api/v1/contact',
        {
          method: 'POST',
          body: JSON.stringify({ ...form, locale: language }),
        },
      );
      setStatus(
        res.emailDeliveryStatus === 'sent'
          ? isAr
            ? 'تم استلام رسالتك وإرسال إشعار بالبريد الإلكتروني بنجاح.'
            : 'Message received and notification email delivered.'
          : isAr
            ? `تم حفظ رسالتك في قاعدة البيانات (${res.id}). ملاحظة: مزود البريد الإلكتروني غير مُعد في هذه البيئة.`
            : `Message saved in database (${res.id}). Note: transactional email provider is not configured in this environment.`,
      );
      setForm((f) => ({ ...f, subject: '', message: '' }));
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <p className="font-mono-tech text-xs uppercase text-[#377DFF]">DIRECT COMMUNICATION</p>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">
            {isAr ? 'تواصل مع عماد' : 'Get In Touch'}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {isAr
              ? 'متاح لاستفسارات تطوير المواقع، بوتات تيليجرام، تشخيص أعطال اللابتوب والكمبيوتر، وتجميع الأجهزة الاحترافية.'
              : 'Reach out for website development, Telegram bots, laptop troubleshooting, PC repair, custom PC builds, or technical support.'}
          </p>

          <div className="surface-panel space-y-3 rounded-xl p-5 text-sm">
            <a
              href="mailto:emad.abdelhalim.dev@gmail.com"
              className="flex items-center gap-2.5 text-[#377DFF] hover:underline"
            >
              <Mail className="h-4 w-4" />
              <span>emad.abdelhalim.dev@gmail.com</span>
            </a>
            <a
              href="https://wa.me/201028835231"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2.5 text-[var(--text-secondary)] hover:text-[#377DFF]"
            >
              <MessageSquare className="h-4 w-4" />
              <span>WhatsApp (+20 102 883 5231)</span>
            </a>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="surface-panel space-y-4 rounded-xl p-6 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={isAr ? 'الاسم' : 'Your Name'}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
            />
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder={isAr ? 'البريد الإلكتروني' : 'Email Address'}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder={isAr ? 'رقم الهاتف (اختياري)' : 'Phone (optional)'}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
            />
            <select
              value={form.inquiryType}
              onChange={(e) => setForm({ ...form, inquiryType: e.target.value })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
            >
              <option value="general">{isAr ? 'استفسار عام' : 'General Inquiry'}</option>
              <option value="website_development">{isAr ? 'تطوير موقع' : 'Website Development'}</option>
              <option value="laptop_troubleshooting">{isAr ? 'صيانة لابتوب' : 'Laptop Troubleshooting'}</option>
              <option value="computer_repair">{isAr ? 'صيانة كمبيوتر' : 'Computer Repair'}</option>
              <option value="custom_pc_build">{isAr ? 'تجميع PC مخصص' : 'Custom PC Build'}</option>
              <option value="technical_support">{isAr ? 'دعم فني' : 'Technical Support'}</option>
            </select>
          </div>

          <input
            type="text"
            required
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder={isAr ? 'الموضوع' : 'Subject'}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
          />

          <textarea
            rows={5}
            required
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder={isAr ? 'اكتب رسالتك هنا...' : 'Write your message...'}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
          />

          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={form.consent}
              onChange={(e) => setForm({ ...form, consent: e.target.checked })}
              required
            />
            <span>
              {isAr
                ? 'أوافق على إرسال بياناتي للرد على هذا الاستفسار.'
                : 'I consent to storing this inquiry so Emad can respond.'}
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#377DFF] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#5390FF] disabled:opacity-50"
          >
            {submitting ? 'Sending...' : isAr ? 'إرسال الرسالة' : 'Send Message'}
          </button>

          {status && <p className="text-sm text-[#377DFF]">{status}</p>}
        </form>
      </div>
    </div>
  );
}
