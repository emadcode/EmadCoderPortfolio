import { LAPTOP_CATEGORIES, type LaptopCategorySpec } from '@emadcoder/shared';
import { useQuery } from '@tanstack/react-query';
import { Info, Laptop } from 'lucide-react';
import { useState } from 'react';
import { LaptopDiagnosticScene, type LaptopPartId } from '../components/three/LaptopDiagnosticScene.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import { apiFetch, fetchServicesWithFallback } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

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
  const { language, theme } = useAppStore();
  const isAr = language === 'ar';
  const isLight = theme === 'light';
  const baseUrl = import.meta.env.BASE_URL;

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
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !form.consent || !services.some((service) => String(service.slug) === form.serviceSlug)) return;
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; id: string; emailDeliveryStatus: string }>(
        '/api/v1/service-requests',
        { method: 'POST', body: JSON.stringify(form) },
      );
      if (!res.ok || !res.id) throw new Error('Service request was not saved');
      setStatusMsg(
        res.emailDeliveryStatus === 'sent'
          ? isAr
            ? 'تم تسجيل طلبك وإرسال إشعار بالبريد الإلكتروني.'
            : 'Service request saved and email notification sent.'
          : isAr
            ? `تم حفظ طلبك في النظام (${res.id}). (إشعار البريد غير مفعل حالياً في هذه البيئة)`
            : `Service request saved (${res.id}). Note: email provider is not configured in this environment.`,
      );
      setForm((f) => ({ ...f, deviceType: '', issueSummary: '' }));
    } catch {
      setStatusMsg(isAr ? 'تعذر إرسال الطلب. حاول مرة تانية أو تواصل مع عماد بالبريد.' : 'Could not send your request. Try again or email Emad.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:py-12">
      {/* 1. Real 3D Laptop Diagnostic Showroom */}
      <section className="grid items-start gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-4">
            <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl">
              {isAr ? 'صيانة الكمبيوتر واللابتوب' : 'Laptop & PC support'}
            </h1>
            <p className="max-w-md text-base leading-relaxed text-[var(--text-secondary)]">
              {isAr
                ? 'لو جهازك بطيء، ويندوز مش بيقلع، أو محتاج تعرف ينفع تزود الرام أو التخزين، ابعتلي موديل الجهاز ووصف المشكلة.'
                : 'If your PC is slow, Windows won’t start, or you’re planning a memory or storage upgrade, send me the model and what you’re seeing.'}
            </p>
            <a href="#service-request" className="inline-flex bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF]">
              {isAr ? 'اطلب مساعدة' : 'Request help'}
            </a>
          </div>

          <div className="space-y-3 border-y border-[var(--border-subtle)] py-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-semibold uppercase text-[#377DFF]">
                <Laptop className="h-3.5 w-3.5" />
                {isAr ? activeLaptop.titleAr : activeLaptop.titleEn}
              </span>
              <button
                type="button"
                onClick={() => setSelectedPart(null)}
                className="font-mono-tech text-[10px] text-[var(--text-muted)] hover:text-[#377DFF]"
              >
                {isAr ? 'إلغاء تحديد القطعة' : 'Clear selected part'}
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-2 font-mono-tech text-[10px]">
              <div><dt className="text-[var(--text-muted)]">{isAr ? 'الشاشة' : 'Display'}</dt><dd className="text-[var(--text-primary)]">{activeLaptop.specs.display}</dd></div>
              <div><dt className="text-[var(--text-muted)]">{isAr ? 'فئة المعالج' : 'CPU class'}</dt><dd className="text-[var(--text-primary)]">{activeLaptop.specs.cpuClass}</dd></div>
              <div><dt className="text-[var(--text-muted)]">RAM</dt><dd className="text-[var(--text-primary)]">{activeLaptop.specs.ram}</dd></div>
              <div><dt className="text-[var(--text-muted)]">{isAr ? 'التخزين' : 'Storage'}</dt><dd className="text-[var(--text-primary)]">{activeLaptop.specs.storage}</dd></div>
            </dl>
            <div className="flex items-start gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
              <p>{isAr ? activeLaptop.upgradeabilityNoteAr : activeLaptop.upgradeabilityNoteEn}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['display', 'keyboard', 'ports', 'cooling', 'ssd', 'ram', 'battery'] as LaptopPartId[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPart(p)}
                aria-pressed={selectedPart === p}
                className={`rounded-full px-3 py-1 font-mono-tech text-[10px] uppercase transition ${
                  selectedPart === p
                    ? 'bg-[#377DFF] font-bold text-white'
                    : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#377DFF]'
                }`}
              >
                {isAr ? ({ display: 'الشاشة', keyboard: 'لوحة المفاتيح', ports: 'المنافذ', cooling: 'التبريد', ssd: 'التخزين', ram: 'الذاكرة', battery: 'البطارية' })[p] : p}
              </button>
            ))}
          </div>

          {selectedPart && (
            <div className="surface-panel rounded-xl p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
              {isAr ? LAPTOP_NOTES[selectedPart].ar : LAPTOP_NOTES[selectedPart].en}
            </div>
          )}
        </div>

        <div id="laptop-preview" className="min-w-0 scroll-mt-24 lg:col-span-7">
          <div
            className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] shadow-2xl"
            style={{
              background: isLight
                ? 'radial-gradient(circle at 50% 42%, #FFFFFF 0%, #E2E8F0 70%, #CBD5E1 100%)'
                : 'radial-gradient(circle at 50% 40%, #1F2636 0%, #111622 60%, #090C12 100%)',
            }}
          >
            <SceneContainer
              transparent
              fov={36}
              className="h-[400px] w-full sm:h-[460px]"
              cameraPosition={[3.2, 2.0, 4.1]}
              ariaLabel="Interactive 3D Laptop Diagnostic Showroom"
              fallback={
                <img
                  src={`${baseUrl}${activeLaptop.image}`}
                  alt={activeLaptop.titleEn}
                  className="h-full w-full object-cover"
                />
              }
            >
              <LaptopDiagnosticScene
                modelVariant={activeLaptop.modelVariant}
                selectedPart={selectedPart}
                onSelectPart={setSelectedPart}
              />
            </SceneContainer>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0A0D14]/70 px-4 py-2 font-mono-tech text-[10px] text-[#94A3B8]">
              <span>{isAr ? 'اسحب لتدوير الجهاز واضغط على القطعة لفحصها.' : 'Drag to rotate the laptop. Select a part to inspect it.'}</span>
              <span>3D Models: Blue Lantern / Vivien Deroche &amp; jackbaeten (CC-BY-4.0)</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4 Distinct Laptop Categories with Real Studio Renders */}
      <section className="space-y-6 border-t border-[var(--border-subtle)] pt-12">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">
          {isAr ? 'فئات أجهزة اللابتوب المدعومة' : 'Supported Laptop Categories'}
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {LAPTOP_CATEGORIES.map((lap) => {
            const active = lap.id === selectedLaptopId;
            return (
              <button
                key={lap.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedLaptopId(lap.id);
                  setSelectedPart(null);
                  document.getElementById('laptop-preview')?.scrollIntoView({ block: 'nearest' });
                }}
                className={`group overflow-hidden rounded-2xl border bg-[var(--bg-surface)] text-start transition ${
                  active ? 'border-[#377DFF] ring-1 ring-[#377DFF]/40' : 'border-[var(--border-subtle)]'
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
                  <h3 className="font-display text-base font-bold">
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

      {/* 3. Verified Services Grid */}
      <section className="space-y-6 border-t border-[var(--border-subtle)] pt-12">
        <h2 className="font-display text-2xl font-bold">
          {isAr ? 'الخدمات المتاحة' : 'Ways I can help'}
        </h2>
        <div className="divide-y divide-[var(--border-subtle)]">
          {services.map((sv) => (
            <div key={String(sv.slug)} className="grid gap-2 py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <h3 className="font-display text-lg font-bold">
                {isAr ? String(sv.title_ar) : String(sv.title_en)}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {isAr ? String(sv.description_ar) : String(sv.description_en)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Service Request Form */}
      <section id="service-request" className="scroll-mt-24 border-t border-[var(--border-subtle)] pt-12">
        <form onSubmit={submitRequest} className="surface-panel mx-auto max-w-3xl space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-2xl font-bold">
            {isAr ? 'طلب خدمة صيانة أو دعم فني' : 'Request Diagnostic / Technical Service'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2 text-sm">
              <span className="block font-medium">{isAr ? 'اسمك' : 'Name'}</span>
              <input
              id="svc-name"
              name="name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={isAr ? 'الاسم الكامل' : 'Full Name'}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            </label>
            <label className="block space-y-2 text-sm">
              <span className="block font-medium">{isAr ? 'البريد الإلكتروني' : 'Email'}</span>
              <input
              id="svc-email"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder={isAr ? 'البريد الإلكتروني' : 'Email Address'}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            </label>
            <label className="block space-y-2 text-sm">
              <span className="block font-medium">{isAr ? 'رقم الهاتف (اختياري)' : 'Phone (optional)'}</span>
              <input
              id="svc-phone"
              name="phone"
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder={isAr ? 'رقم الهاتف / واتساب (اختياري)' : 'Phone / WhatsApp (optional)'}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            </label>
            <label className="block space-y-2 text-sm">
              <span className="block font-medium">{isAr ? 'الخدمة المطلوبة' : 'Service'}</span>
              <select
              id="svc-type"
              name="serviceSlug"
              required
              value={form.serviceSlug}
              onChange={(e) => setForm({ ...form, serviceSlug: e.target.value })}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            >
              <option value="">{isAr ? 'اختار الخدمة' : 'Choose a service'}</option>
              {services.map((s) => (
                <option key={String(s.slug)} value={String(s.slug)}>
                  {isAr ? String(s.title_ar) : String(s.title_en)}
                </option>
              ))}
            </select>
            </label>
          </div>
          <label className="block space-y-2 text-sm">
              <span className="block font-medium">{isAr ? 'موديل الجهاز' : 'Device model'}</span>
              <input
            id="svc-device"
            name="deviceType"
            type="text"
            required
            value={form.deviceType}
            onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
            placeholder={isAr ? 'نوع الجهاز (مثال: Lenovo Legion 5 / Desktop PC)' : 'Device Model (e.g. Lenovo Legion 5 / Custom PC)'}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
          />
            </label>
          <label className="block space-y-2 text-sm">
              <span className="block font-medium">{isAr ? 'وصف المشكلة' : 'What’s happening?'}</span>
              
            </label>APTOP_CATEGORIES, type LaptopCategorySpec } from '@emadcoder/shared';
import { useQuery } from '@tanstack/react-query';
import { Info, Laptop } from 'lucide-react';
import { useState } from 'react';
import { LaptopDiagnosticScene, type LaptopPartId } from '../components/three/LaptopDiagnosticScene.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import { apiFetch, fetchServicesWithFallback } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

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
  const { language, theme } = useAppStore();
  const isAr = language === 'ar';
  const isLight = theme === 'light';
  const baseUrl = import.meta.env.BASE_URL;

  const [selectedLaptopId, setSelectedLaptopId] = useState<LaptopCategorySpec['id']>('gaming');
  const [selectedPart, setSelectedPart] = useState<LaptopPartId | null>(null);
  const { data } = useQuery({ queryKey: ['services'], queryFn: fetchServicesWithFallback });
  const services = data?.services ?? [];

  const activeLaptop = LAPTOP_CATEGORIES.find((l) => l.id === selectedLaptopId) ?? LAPTOP_CATEGORIES[1];

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    serviceSlug: 'laptop-troubleshooting',
    deviceType: '',
    issueSummary: '',
    preferredContact: 'email' as 'email' | 'whatsapp' | 'phone',
    consent: false,
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !form.consent || !services.some((service) => String(service.slug) === form.serviceSlug)) return;
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; id: string; emailDeliveryStatus: string }>(
        '/api/v1/service-requests',
        { method: 'POST', body: JSON.stringify(form) },
      );
      if (!res.ok || !res.id) throw new Error('Service request was not saved');
      setStatusMsg(
        res.emailDeliveryStatus === 'sent'
          ? isAr
            ? 'تم تسجيل طلبك وإرسال إشعار بالبريد الإلكتروني.'
            : 'Service request saved and email notification sent.'
          : isAr
            ? `تم حفظ طلبك في النظام (${res.id}). (إشعار البريد غير مفعل حالياً في هذه البيئة)`
            : `Service request saved (${res.id}). Note: email provider is not configured in this environment.`,
      );
      setForm((f) => ({ ...f, deviceType: '', issueSummary: '' }));
    } catch {
      setStatusMsg(isAr ? 'تعذر إرسال الطلب. حاول مرة تانية أو تواصل مع عماد بالبريد.' : 'Could not send your request. Try again or email Emad.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:py-12">
      {/* 1. Real 3D Laptop Diagnostic Showroom */}
      <section className="grid items-start gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-4">
            <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl">
              {isAr ? 'صيانة الكمبيوتر واللابتوب' : 'Laptop & PC support'}
            </h1>
            <p className="max-w-md text-base leading-relaxed text-[var(--text-secondary)]">
              {isAr
                ? 'لو جهازك بطيء، ويندوز مش بيقلع، أو محتاج تعرف ينفع تزود الرام أو التخزين، ابعتلي موديل الجهاز ووصف المشكلة.'
                : 'If your PC is slow, Windows won’t start, or you’re planning a memory or storage upgrade, send me the model and what you’re seeing.'}
            </p>
            <a href="#service-request" className="inline-flex bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF]">
              {isAr ? 'اطلب مساعدة' : 'Request help'}
            </a>
          </div>

          <div className="space-y-3 border-y border-[var(--border-subtle)] py-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-semibold uppercase text-[#377DFF]">
                <Laptop className="h-3.5 w-3.5" />
                {isAr ? activeLaptop.titleAr : activeLaptop.titleEn}
              </span>
              <button
                type="button"
                onClick={() => setSelectedPart(null)}
                className="font-mono-tech text-[10px] text-[var(--text-muted)] hover:text-[#377DFF]"
              >
                {isAr ? 'إلغاء تحديد القطعة' : 'Clear selected part'}
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-2 font-mono-tech text-[10px]">
              <div><dt className="text-[var(--text-muted)]">{isAr ? 'الشاشة' : 'Display'}</dt><dd className="text-[var(--text-primary)]">{activeLaptop.specs.display}</dd></div>
              <div><dt className="text-[var(--text-muted)]">{isAr ? 'فئة المعالج' : 'CPU class'}</dt><dd className="text-[var(--text-primary)]">{activeLaptop.specs.cpuClass}</dd></div>
              <div><dt className="text-[var(--text-muted)]">RAM</dt><dd className="text-[var(--text-primary)]">{activeLaptop.specs.ram}</dd></div>
              <div><dt className="text-[var(--text-muted)]">{isAr ? 'التخزين' : 'Storage'}</dt><dd className="text-[var(--text-primary)]">{activeLaptop.specs.storage}</dd></div>
            </dl>
            <div className="flex items-start gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
              <p>{isAr ? activeLaptop.upgradeabilityNoteAr : activeLaptop.upgradeabilityNoteEn}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['display', 'keyboard', 'ports', 'cooling', 'ssd', 'ram', 'battery'] as LaptopPartId[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPart(p)}
                aria-pressed={selectedPart === p}
                className={`rounded-full px-3 py-1 font-mono-tech text-[10px] uppercase transition ${
                  selectedPart === p
                    ? 'bg-[#377DFF] font-bold text-white'
                    : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#377DFF]'
                }`}
              >
                {isAr ? ({ display: 'الشاشة', keyboard: 'لوحة المفاتيح', ports: 'المنافذ', cooling: 'التبريد', ssd: 'التخزين', ram: 'الذاكرة', battery: 'البطارية' })[p] : p}
              </button>
            ))}
          </div>

          {selectedPart && (
            <div className="surface-panel rounded-xl p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
              {isAr ? LAPTOP_NOTES[selectedPart].ar : LAPTOP_NOTES[selectedPart].en}
            </div>
          )}
        </div>

        <div id="laptop-preview" className="min-w-0 scroll-mt-24 lg:col-span-7">
          <div
            className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] shadow-2xl"
            style={{
              background: isLight
                ? 'radial-gradient(circle at 50% 42%, #FFFFFF 0%, #E2E8F0 70%, #CBD5E1 100%)'
                : 'radial-gradient(circle at 50% 40%, #1F2636 0%, #111622 60%, #090C12 100%)',
            }}
          >
            <SceneContainer
              transparent
              fov={36}
              className="h-[400px] w-full sm:h-[460px]"
              cameraPosition={[3.2, 2.0, 4.1]}
              ariaLabel="Interactive 3D Laptop Diagnostic Showroom"
              fallback={
                <img
                  src={`${baseUrl}${activeLaptop.image}`}
                  alt={activeLaptop.titleEn}
                  className="h-full w-full object-cover"
                />
              }
            >
              <LaptopDiagnosticScene
                modelVariant={activeLaptop.modelVariant}
                selectedPart={selectedPart}
                onSelectPart={setSelectedPart}
              />
            </SceneContainer>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0A0D14]/70 px-4 py-2 font-mono-tech text-[10px] text-[#94A3B8]">
              <span>{isAr ? 'اسحب لتدوير الجهاز واضغط على القطعة لفحصها.' : 'Drag to rotate the laptop. Select a part to inspect it.'}</span>
              <span>3D Models: Blue Lantern / Vivien Deroche &amp; jackbaeten (CC-BY-4.0)</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4 Distinct Laptop Categories with Real Studio Renders */}
      <section className="space-y-6 border-t border-[var(--border-subtle)] pt-12">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">
          {isAr ? 'فئات أجهزة اللابتوب المدعومة' : 'Supported Laptop Categories'}
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {LAPTOP_CATEGORIES.map((lap) => {
            const active = lap.id === selectedLaptopId;
            return (
              <button
                key={lap.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedLaptopId(lap.id);
                  setSelectedPart(null);
                  document.getElementById('laptop-preview')?.scrollIntoView({ block: 'nearest' });
                }}
                className={`group overflow-hidden rounded-2xl border bg-[var(--bg-surface)] text-start transition ${
                  active ? 'border-[#377DFF] ring-1 ring-[#377DFF]/40' : 'border-[var(--border-subtle)]'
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
                  <h3 className="font-display text-base font-bold">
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

      {/* 3. Verified Services Grid */}
      <section className="space-y-6 border-t border-[var(--border-subtle)] pt-12">
        <h2 className="font-display text-2xl font-bold">
          {isAr ? 'الخدمات المتاحة' : 'Ways I can help'}
        </h2>
        <div className="divide-y divide-[var(--border-subtle)]">
          {services.map((sv) => (
            <div key={String(sv.slug)} className="grid gap-2 py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <h3 className="font-display text-lg font-bold">
                {isAr ? String(sv.title_ar) : String(sv.title_en)}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {isAr ? String(sv.description_ar) : String(sv.description_en)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Service Request Form */}
      <section id="service-request" className="scroll-mt-24 border-t border-[var(--border-subtle)] pt-12">
        <form onSubmit={submitRequest} className="surface-panel mx-auto max-w-3xl space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-2xl font-bold">
            {isAr ? 'طلب خدمة صيانة أو دعم فني' : 'Request Diagnostic / Technical Service'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2 text-sm">
              <span className="block font-medium">{isAr ? 'اسمك' : 'Name'}</span>
              <input
              id="svc-name"
              name="name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={isAr ? 'الاسم الكامل' : 'Full Name'}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            </label>
            <label className="block space-y-2 text-sm">
              <span className="block font-medium">{isAr ? 'البريد الإلكتروني' : 'Email'}</span>
              <input
              id="svc-email"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder={isAr ? 'البريد الإلكتروني' : 'Email Address'}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            </label>
            <label className="block space-y-2 text-sm">
              <span className="block font-medium">{isAr ? 'رقم الهاتف (اختياري)' : 'Phone (optional)'}</span>
              <input
              id="svc-phone"
              name="phone"
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder={isAr ? 'رقم الهاتف / واتساب (اختياري)' : 'Phone / WhatsApp (optional)'}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            </label>
            <label className="block space-y-2 text-sm">
              <span className="block font-medium">{isAr ? 'الخدمة المطلوبة' : 'Service'}</span>
              <select
              id="svc-type"
              name="serviceSlug"
              value={form.serviceSlug}
              onChange={(e) => setForm({ ...form, serviceSlug: e.target.value })}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            >
              {services.map((s) => (
                <option key={String(s.slug)} value={String(s.slug)}>
                  {isAr ? String(s.title_ar) : String(s.title_en)}
                </option>
              ))}
            </select>
            </label>
          </div>
          <label className="block space-y-2 text-sm">
              <span className="block font-medium">{isAr ? 'موديل الجهاز' : 'Device model'}</span>
              <input
            id="svc-device"
            name="deviceType"
            type="text"
            required
            value={form.deviceType}
            onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
            placeholder={isAr ? 'نوع الجهاز (مثال: Lenovo Legion 5 / Desktop PC)' : 'Device Model (e.g. Lenovo Legion 5 / Custom PC)'}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
          />
            </label>
          <textarea
            id="svc-issue"
            name="issueSummary"
            rows={4}
            required
            value={form.issueSummary}
            onChange={(e) => setForm({ ...form, issueSummary: e.target.value })}
            placeholder={isAr ? 'اشرح المشكلة أو المطلوب بالتفصيل...' : 'Describe the issue or technical requirement...'}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
          />
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" required checked={form.consent} onChange={(event) => setForm({ ...form, consent: event.target.checked })} />
            <span>{isAr ? 'أوافق على استخدام بياناتي للرد على الطلب.' : 'I agree to be contacted about this request.'}</span>
          </label>
          <button
            type="submit"
            disabled={submitting || services.length === 0 || !form.consent}
            className="rounded-full bg-[#377DFF] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#5390FF] disabled:opacity-50"
          >
            {submitting ? (isAr ? 'جاري الإرسال…' : 'Sending…') : isAr ? 'إرسال الطلب' : 'Submit Service Request'}
          </button>
          <p role="status" className="text-sm text-[var(--text-secondary)]">{statusMsg}</p>
          <a className="inline-block text-sm underline" href="mailto:emad.abdelhalim.dev@gmail.com">{isAr ? 'راسلني بالبريد' : 'Email me'}</a>
        </form>
      </section>
    </div>
  );
}
