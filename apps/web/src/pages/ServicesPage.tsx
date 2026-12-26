import { LAPTOP_CATEGORIES, type LaptopCategorySpec } from '@emadcoder/shared';
import { useQuery } from '@tanstack/react-query';
import { Info, Laptop, Wrench } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { BezelPanel } from '../components/BezelPanel.js';
import { SplitHeading } from '../components/SplitHeading.js';
import type { LaptopPartId } from '../components/three/LaptopDiagnosticScene.js';
import { apiFetch, fetchServicesWithFallback, hasLiveBackend } from '../lib/api.js';
import { isWeakDevice, isWebGLAvailable } from '../lib/webgl.js';
import { useAppStore } from '../store/useAppStore.js';

const LazyLaptop3DShowroom = lazy(() => import('../components/three/Laptop3DShowroom.js'));

const LAPTOP_NOTES: Record<LaptopPartId, { en: string; ar: string }> = {
  display: {
    en: 'Display & GPU Driver Diagnostics — panel resolution, refresh rate, backlight, and graphics driver stability.',
    ar: 'فحص الشاشة وتعريفات كرت الشاشة ودقة العرض واستقرار الصورة.',
  },
  keyboard: {
    en: 'Keyboard, Trackpad & Input Checks — key response, firmware drivers, and palm-rejection tuning.',
    ar: 'فحص الكيبورد ولوحة اللمس وتعريفات الإدخال.',
  },
  ports: {
    en: 'I/O Ports & Charging Diagnostics — USB-C/Thunderbolt, HDMI output, audio jack, and charger detection.',
    ar: 'فحص المنافذ والشحن وUSB-C وHDMI والصوت.',
  },
  ssd: {
    en: 'NVMe / SATA Storage — SMART health check, Windows clean install, cloning, and safe partitioning.',
    ar: 'فحص سلامة قرص التخزين، تثبيت Windows النظيف، والترقيات الآمنة.',
  },
  ram: {
    en: 'Memory Diagnostics & Upgrades — stability checks and SO-DIMM expansion where chassis allows.',
    ar: 'فحص استقرار الذاكرة وترقيتها للأجهزة التي تدعم الترقية.',
  },
  cooling: {
    en: 'Thermal Diagnostics — fan inspection, dust clearing, and thermal throttling analysis under load.',
    ar: 'فحص التبريد وتنظيف المراوح ومعالجة ارتفاع الحرارة وهبوط الأداء.',
  },
  battery: {
    en: 'Power & Battery Health — wear-level inspection, cycle reports, and power-plan tuning.',
    ar: 'فحص كفاءة البطارية وضبط خطط الطاقة.',
  },
};

export function ServicesPage() {
  const { language, theme, classicMode } = useAppStore();
  const isAr = language === 'ar';
  const isLight = theme === 'light';
  const baseUrl = import.meta.env.BASE_URL;
  const isStaticMode = !hasLiveBackend();
  const [canUse3D] = useState(() => isWebGLAvailable() && !isWeakDevice());

  const [selectedLaptopId, setSelectedLaptopId] = useState<LaptopCategorySpec['id']>('gaming');
  const [selectedPart, setSelectedPart] = useState<LaptopPartId | null>(null);
  const { data } = useQuery({ queryKey: ['services'], queryFn: fetchServicesWithFallback });
  const services = data?.services ?? [];

  const activeLaptop = LAPTOP_CATEGORIES.find((l) => l.id === selectedLaptopId) ?? LAPTOP_CATEGORIES[1];

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    serviceSlug: '',
    deviceType: '',
    issueSummary: '',
    preferredContact: 'email' as 'email' | 'whatsapp' | 'phone',
    consent: false,
  });
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !form.consent || !services.some((service) => String(service.slug) === form.serviceSlug)) return;
    if (isStaticMode) {
      const subject = encodeURIComponent(`Service Request: ${form.serviceSlug} (${form.deviceType || 'Device'})`);
      const body = encodeURIComponent(
        [
          `Name: ${form.name}`,
          `Email: ${form.email}`,
          form.phone ? `Phone: ${form.phone}` : '',
          `Service: ${form.serviceSlug}`,
          `Device: ${form.deviceType}`,
          `Preferred Contact: ${form.preferredContact}`,
          '',
          form.issueSummary,
        ]
          .filter(Boolean)
          .join('\n'),
      );
      window.location.href = `mailto:emad.abdelhalim.dev@gmail.com?subject=${subject}&body=${body}`;
      setStatusMsg({
        kind: 'ok',
        text: isAr
          ? 'تم فتح تطبيق البريد بطلب الصيانة جاهزاً للإرسال مباشرة.'
          : 'Opened your email app with your service request ready to send directly.',
      });
      return;
    }
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; id: string; emailDeliveryStatus: string }>(
        '/api/v1/service-requests',
        { method: 'POST', body: JSON.stringify(form) },
      );
      if (!res.ok || !res.id) throw new Error('Service request was not saved');
      setStatusMsg({
        kind: 'ok',
        text:
          res.emailDeliveryStatus === 'sent'
            ? isAr
              ? 'تم تسجيل طلبك وإرسال إشعار بالبريد الإلكتروني.'
              : 'Service request saved and email notification sent.'
            : isAr
              ? `تم حفظ طلبك في النظام (${res.id}). (إشعار البريد غير مفعل حالياً في هذه البيئة)`
              : `Service request saved (${res.id}). Note: email provider is not configured in this environment.`,
      });
      setForm((f) => ({ ...f, deviceType: '', issueSummary: '' }));
    } catch (err) {
      setStatusMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? `${err.message} ${isAr ? 'بياناتك محفوظة كما هي.' : 'Your draft is preserved.'}`
            : isAr
              ? 'تعذر الإرسال، بياناتك ما زالت محفوظة.'
              : 'Submission failed. Your draft is preserved.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-20 px-4 py-10 sm:px-6 lg:py-14">
      {/* 1. Real 3D Laptop Diagnostic Showroom */}
      <section className="grid items-start gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-3">
            <SplitHeading
              as="h1"
              trigger="mount"
              className="font-display text-4xl font-bold leading-tight tracking-[-0.03em] sm:text-5xl"
            >
              {isAr ? 'صيانة الكمبيوتر واللابتوب' : 'Laptop & PC support'}
            </SplitHeading>
            <p className="max-w-md text-base leading-relaxed text-[var(--text-secondary)]">
              {isAr
                ? 'لو جهازك بطيء، ويندوز مش بيقلع، أو محتاج تعرف ينفع تزود الرام أو التخزين، ابعتلي موديل الجهاز ووصف المشكلة.'
                : 'If your PC is slow, Windows won’t start, or you’re planning a memory or storage upgrade, send me the model and what you’re seeing.'}
            </p>
            <a
              href="#service-request"
              className="inline-flex min-h-11 items-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
            >
              {isAr ? 'اطلب مساعدة' : 'Request help'}
            </a>
          </div>

          <BezelPanel coreClassName="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-semibold uppercase text-[var(--accent-text)]">
                <Laptop className="h-3.5 w-3.5" aria-hidden="true" />
                {isAr ? activeLaptop.titleAr : activeLaptop.titleEn}
              </span>
              <button
                type="button"
                onClick={() => setSelectedPart(null)}
                className="font-mono-tech text-[11px] text-[var(--text-muted)] transition hover:text-[var(--accent-text)]"
              >
                {isAr ? 'إعادة ضبط' : 'Reset View'}
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-3 font-mono-tech text-[11px]">
              <div>
                <dt className="text-[var(--text-muted)]">{isAr ? 'الشاشة' : 'Display'}</dt>
                <dd className="text-[var(--text-primary)]">{activeLaptop.specs.display}</dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">{isAr ? 'المعالج' : 'CPU Class'}</dt>
                <dd className="text-[var(--text-primary)]">{activeLaptop.specs.cpuClass}</dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">{isAr ? 'الذاكرة' : 'RAM'}</dt>
                <dd className="text-[var(--text-primary)]">{activeLaptop.specs.ram}</dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">{isAr ? 'التخزين' : 'Storage'}</dt>
                <dd className="text-[var(--text-primary)]">{activeLaptop.specs.storage}</dd>
              </div>
            </dl>
            <div className="flex items-start gap-2 border-t border-[var(--hairline)] pt-3 text-xs text-[var(--text-secondary)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-secondary)]" aria-hidden="true" />
              <p>{isAr ? activeLaptop.upgradeabilityNoteAr : activeLaptop.upgradeabilityNoteEn}</p>
            </div>
          </BezelPanel>

          <div className="flex flex-wrap gap-2">
            {(['display', 'keyboard', 'ports', 'cooling', 'ssd', 'ram', 'battery'] as LaptopPartId[]).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={selectedPart === p}
                onClick={() => setSelectedPart(p)}
                className={`min-h-9 rounded-full px-3.5 py-1.5 font-mono-tech text-[11px] uppercase transition ${selectedPart === p
                  ? 'bg-[var(--accent)] font-bold text-white'
                  : 'border border-[var(--hairline-strong)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                  }`}
              >
                {p}
              </button>
            ))}
          </div>

          {selectedPart && (
            <div className="border-s-2 border-[var(--accent)] ps-4 text-sm leading-relaxed text-[var(--text-secondary)]">
              {isAr ? LAPTOP_NOTES[selectedPart].ar : LAPTOP_NOTES[selectedPart].en}
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <BezelPanel coreClassName="overflow-hidden p-0">
            <div
              style={{
                background: isLight
                  ? 'radial-gradient(circle at 50% 42%, #FFFFFF 0%, #E2E8F0 70%, #CBD5E1 100%)'
                  : 'radial-gradient(circle at 50% 40%, #1F2636 0%, #111622 60%, #090C12 100%)',
              }}
            >
              {!classicMode && canUse3D ? (
                <Suspense
                  fallback={
                    <img
                      src={`${baseUrl}${activeLaptop.image}`}
                      alt={activeLaptop.titleEn}
                      className="h-[380px] w-full object-cover sm:h-[460px]"
                    />
                  }
                >
                  <LazyLaptop3DShowroom
                    modelVariant={activeLaptop.modelVariant}
                    selectedPart={selectedPart}
                    onSelectPart={setSelectedPart}
                    fallback={
                      <img
                        src={`${baseUrl}${activeLaptop.image}`}
                        alt={activeLaptop.titleEn}
                        className="h-full w-full object-cover"
                      />
                    }
                  />
                </Suspense>
              ) : (
                <img
                  src={`${baseUrl}${activeLaptop.image}`}
                  alt={activeLaptop.titleEn}
                  className="h-[380px] w-full object-cover sm:h-[460px]"
                />
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0A0D14]/75 px-4 py-2 font-mono-tech text-[10px] text-[#94A3B8]">
                <span>{isAr ? 'اسحب للدوران · انقر على النقاط للفحص' : 'Drag to orbit · Click hotspots to focus'}</span>
                <bdi dir="ltr">Models: Blue Lantern / Vivien Deroche &amp; jackbaeten (CC-BY-4.0)</bdi>
              </div>
            </div>
          </BezelPanel>
        </div>
      </section>

      {/* 2. 4 Distinct Laptop Categories with Real Studio Renders */}
      <section className="space-y-8 border-t border-[var(--hairline)] pt-14">
        <SplitHeading as="h2" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {isAr ? 'فئات أجهزة اللابتوب المدعومة' : 'Supported Laptop Categories'}
        </SplitHeading>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {LAPTOP_CATEGORIES.map((lap) => {
            const active = lap.id === selectedLaptopId;
            return (
              <button
                key={lap.id}
                type="button"
                onClick={() => {
                  setSelectedLaptopId(lap.id);
                  setSelectedPart(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`group overflow-hidden rounded-2xl border bg-[var(--bg-surface)] text-start transition hover:-translate-y-0.5 ${active
                  ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/40'
                  : 'border-[var(--hairline)] hover:border-[var(--hairline-strong)]'
                  }`}
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#0E1320]">
                  <img
                    src={`${baseUrl}${lap.image}`}
                    alt={lap.titleEn}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="space-y-1.5 p-4">
                  <span className="inline-block h-1 w-8 rounded-full" style={{ backgroundColor: lap.accentColor }} />
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {isAr ? lap.titleAr : lap.titleEn}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {isAr ? lap.summaryAr : lap.summaryEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Verified Services — Clean Hairline Numbered Index */}
      <section className="space-y-8 border-t border-[var(--hairline)] pt-14">
        <SplitHeading as="h2" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {isAr ? 'الخدمات المتاحة' : 'Verified Technical Services'}
        </SplitHeading>
        <div className="grid gap-x-10 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)] md:grid-cols-2 md:divide-y-0">
          {services.map((sv, idx) => (
            <div
              key={String(sv.slug)}
              className="flex items-start gap-4 border-b border-[var(--hairline)] py-6"
            >
              <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] font-mono-tech text-xs text-[var(--accent-text)]">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div className="space-y-1">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-[var(--text-primary)]">
                  <span>{isAr ? String(sv.title_ar) : String(sv.title_en)}</span>
                  <Wrench className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isAr ? String(sv.description_ar) : String(sv.description_en)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Accessible Service Request Form */}
      <section id="service-request" className="border-t border-[var(--hairline)] pt-14">
        <BezelPanel className="mx-auto max-w-3xl" coreClassName="p-6 sm:p-8">
          <form onSubmit={submitRequest} aria-busy={submitting} className="space-y-6">
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {isAr ? 'طلب خدمة صيانة أو دعم فني' : 'Request Diagnostic / Technical Service'}
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="svc-name" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {isAr ? 'الاسم الكامل' : 'Full Name'}
                </label>
                <input
                  id="svc-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={isAr ? 'اكتب اسمك' : 'Your full name'}
                  className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="svc-email" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  id="svc-email"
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

              <div className="space-y-1.5">
                <label htmlFor="svc-phone" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {isAr ? 'الهاتف / واتساب (اختياري)' : 'Phone / WhatsApp (optional)'}
                </label>
                <input
                  id="svc-phone"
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
                <label htmlFor="svc-type" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {isAr ? 'نوع الخدمة' : 'Service Type'}
                </label>
                <select
                  id="svc-type"
                  name="serviceSlug"
                  required
                  value={form.serviceSlug}
                  onChange={(e) => setForm({ ...form, serviceSlug: e.target.value })}
                  className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                >
                  <option value="">{isAr ? 'اختار الخدمة' : 'Choose a service'}</option>
                  {services.map((s) => (
                    <option key={String(s.slug)} value={String(s.slug)}>
                      {isAr ? String(s.title_ar) : String(s.title_en)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="svc-device" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                {isAr ? 'موديل الجهاز' : 'Device Model'}
              </label>
              <input
                id="svc-device"
                name="deviceType"
                type="text"
                required
                value={form.deviceType}
                onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
                placeholder={isAr ? 'مثال: Lenovo Legion 5 / Desktop PC' : 'e.g. Lenovo Legion 5 / Custom PC'}
                className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="svc-issue" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                {isAr ? 'وصف المشكلة' : 'Issue Summary'}
              </label>
              <textarea
                id="svc-issue"
                name="issueSummary"
                rows={4}
                required
                value={form.issueSummary}
                onChange={(e) => setForm({ ...form, issueSummary: e.target.value })}
                placeholder={isAr ? 'اشرح المشكلة أو المطلوب بالتفصيل...' : 'Describe the issue or technical requirement...'}
                className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                required
                checked={form.consent}
                onChange={(event) => setForm({ ...form, consent: event.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
              />
              <span>
                {isAr
                  ? 'أوافق على استخدام بياناتي للرد على الطلب.'
                  : 'I agree to be contacted about this request.'}
              </span>
            </label>

            <div className="space-y-3">
              {isStaticMode && (
                <p className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)]/70 px-3 py-2 text-xs text-[var(--text-secondary)]">
                  {isAr
                    ? 'الاستضافة الحالية ثابتة (GitHub Pages): يفتح زر الإرسال طلب الصيانة في البريد الإلكتروني مباشرة.'
                    : 'Static hosting mode (GitHub Pages): submitting opens a pre-filled email request directly — no backend required.'}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={submitting || !form.consent || services.length === 0}
                  className="min-h-11 rounded-full bg-[var(--accent)] px-7 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
                >
                  {submitting
                    ? isAr ? 'جاري الإرسال...' : 'Submitting...'
                    : isStaticMode
                      ? isAr ? 'إرسال الطلب عبر البريد' : 'Send Request via Email'
                      : isAr ? 'إرسال الطلب' : 'Submit Service Request'}
                </button>
                <p
                  role="status"
                  aria-live="polite"
                  className={`text-sm ${statusMsg?.kind === 'error' ? 'text-red-400' : 'text-[var(--accent-text)]'
                    }`}
                >
                  {statusMsg?.text}
                </p>
              </div>
            </div>
          </form>
        </BezelPanel>
      </section>
    </div>
  );
}
