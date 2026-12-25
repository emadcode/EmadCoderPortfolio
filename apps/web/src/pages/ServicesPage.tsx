import { useQuery } from '@tanstack/react-query';
import { Wrench } from 'lucide-react';
import { useState } from 'react';
import { LaptopDiagnosticScene, type LaptopPartId } from '../components/three/LaptopDiagnosticScene.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import { apiFetch, fetchServicesWithFallback } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

const LAPTOP_NOTES: Record<LaptopPartId, { en: string; ar: string }> = {
  display: {
    en: 'Display & GPU Driver Diagnostics — resolution, refresh rate, and graphics driver stability.',
    ar: 'فحص الشاشة وتعريفات كرت الشاشة واستقرار العرض.',
  },
  ssd: {
    en: 'NVMe / SATA Storage — SMART health check, Windows clean install, and data-safe partitioning.',
    ar: 'فحص سلامة قرص التخزين، تثبيت Windows النظيف، وتقسيم الأقراص.',
  },
  ram: {
    en: 'Memory Upgrade & Testing — dual-channel RAM capacity expansion and stability verification.',
    ar: 'ترقية الذاكرة العشوائية وفحص الاستقرار.',
  },
  cooling: {
    en: 'Thermal Diagnostics — fan inspection, dust clearing, and thermal throttling analysis.',
    ar: 'فحص التبريد، تنظيف المراوح، ومعالجة ارتفاع الحرارة.',
  },
  battery: {
    en: 'Power & Battery Health — wear-level inspection and power plan optimization.',
    ar: 'فحص كفاءة البطارية وضبط خطط الطاقة.',
  },
};

export function ServicesPage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const [openInternals, setOpenInternals] = useState(true);
  const [selectedPart, setSelectedPart] = useState<LaptopPartId | null>('cooling');
  const { data } = useQuery({ queryKey: ['services'], queryFn: fetchServicesWithFallback });
  const services = data?.services ?? [];

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    serviceSlug: 'laptop-troubleshooting',
    deviceType: '',
    issueSummary: '',
    preferredContact: 'email' as 'email' | 'whatsapp' | 'phone',
    consent: true,
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; id: string; emailDeliveryStatus: string }>(
        '/api/v1/service-requests',
        { method: 'POST', body: JSON.stringify(form) },
      );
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
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6">
      {/* Diagnostic Lab 3D */}
      <section className="grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <p className="font-mono-tech text-xs uppercase text-[#377DFF]">DIAGNOSTIC LAB</p>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">
            {isAr ? 'معمل الصيانة وتشخيص الأعطال' : 'Laptop & PC Diagnostic Lab'}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {isAr
              ? 'خدمات موثوقة في تثبيت Windows والتعريفات، تشخيص أعطال اللابتوب والكمبيوتر، وتجميع الأجهزة الاحترافية.'
              : 'Verified services in Windows installation, driver setup, laptop & PC troubleshooting, custom PC assembly, and system optimization.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOpenInternals(!openInternals)}
              className="rounded-lg bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white"
            >
              {openInternals
                ? isAr
                  ? 'إغلاق غطاء اللابتوب'
                  : 'Close Internals'
                : isAr
                  ? 'فتح مكونات اللابتوب'
                  : 'Inspect Internals'}
            </button>
            {(['cooling', 'ssd', 'ram', 'battery', 'display'] as LaptopPartId[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPart(p)}
                className={`rounded-md px-2.5 py-1.5 font-mono-tech text-xs uppercase ${
                  selectedPart === p
                    ? 'border border-[#377DFF] bg-[#377DFF]/15 text-[#377DFF]'
                    : 'border border-[var(--border-subtle)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          {selectedPart && (
            <div className="surface-panel rounded-xl p-4 text-sm">
              {isAr ? LAPTOP_NOTES[selectedPart].ar : LAPTOP_NOTES[selectedPart].en}
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <SceneContainer
            className="h-[360px] w-full"
            cameraPosition={[3.2, 2.2, 3.6]}
            ariaLabel="Interactive 3D Laptop Diagnostic Workbench"
            fallback={
              <div className="surface-panel flex h-full items-center justify-center rounded-xl p-6 text-sm">
                Interactive Laptop Diagnostic Lab — Windows, Drivers, SSD/RAM Upgrades, Thermal & Troubleshooting.
              </div>
            }
          >
            <LaptopDiagnosticScene
              openInternals={openInternals}
              selectedPart={selectedPart}
              onSelectPart={setSelectedPart}
            />
          </SceneContainer>
        </div>
      </section>

      {/* Verified Services Grid */}
      <section className="space-y-6 border-t border-[var(--border-subtle)] pt-12">
        <h2 className="font-display text-2xl font-bold">
          {isAr ? 'الخدمات المتاحة' : 'Verified Technical Services'}
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          {services.map((sv) => (
            <div key={String(sv.slug)} className="surface-panel rounded-xl p-5">
              <Wrench className="h-5 w-5 text-[#377DFF]" />
              <h3 className="mt-3 font-display text-lg font-bold">
                {isAr ? String(sv.title_ar) : String(sv.title_en)}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {isAr ? String(sv.description_ar) : String(sv.description_en)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Service Request Form */}
      <section className="border-t border-[var(--border-subtle)] pt-12">
        <form onSubmit={submitRequest} className="surface-panel mx-auto max-w-3xl space-y-4 rounded-xl p-6">
          <h2 className="font-display text-2xl font-bold">
            {isAr ? 'طلب خدمة صيانة أو دعم فني' : 'Request Diagnostic / Technical Service'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={isAr ? 'الاسم الكامل' : 'Full Name'}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder={isAr ? 'البريد الإلكتروني' : 'Email Address'}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder={isAr ? 'رقم الهاتف / واتساب (اختياري)' : 'Phone / WhatsApp (optional)'}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <select
              value={form.serviceSlug}
              onChange={(e) => setForm({ ...form, serviceSlug: e.target.value })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            >
              {services.map((s) => (
                <option key={String(s.slug)} value={String(s.slug)}>
                  {isAr ? String(s.title_ar) : String(s.title_en)}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            value={form.deviceType}
            onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
            placeholder={isAr ? 'نوع الجهاز (مثال: Dell XPS 15 / Desktop PC)' : 'Device Model (e.g. Lenovo Legion 5 / Custom PC)'}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
          />
          <textarea
            rows={4}
            required
            value={form.issueSummary}
            onChange={(e) => setForm({ ...form, issueSummary: e.target.value })}
            placeholder={isAr ? 'اشرح المشكلة أو المطلوب بالتفصيل...' : 'Describe the issue or technical requirement...'}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#377DFF] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#5390FF] disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : isAr ? 'إرسال الطلب' : 'Submit Service Request'}
          </button>
          {statusMsg && <p className="text-sm text-[#377DFF]">{statusMsg}</p>}
        </form>
      </section>
    </div>
  );
}
