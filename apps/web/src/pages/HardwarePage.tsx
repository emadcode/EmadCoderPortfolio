import {
  PC_BUILD_CATEGORIES,
  validatePCCompatibility,
  type PCComponentSpec,
} from '@emadcoder/shared';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Download, Layers, Lightbulb, Share2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { HeroRigScene, type RigComponentId } from '../components/three/HeroRigScene.js';
import { PCBuilderScene } from '../components/three/PCBuilderScene.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import { apiFetch, fetchPCComponentsWithFallback } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

const CATEGORIES: Array<{ key: PCComponentSpec['category']; labelEn: string; labelAr: string }> = [
  { key: 'cpu', labelEn: 'Processor (CPU)', labelAr: 'المعالج' },
  { key: 'motherboard', labelEn: 'Motherboard', labelAr: 'اللوحة الأم' },
  { key: 'gpu', labelEn: 'Graphics Card (GPU)', labelAr: 'كرت الشاشة' },
  { key: 'ram', labelEn: 'Memory (RAM)', labelAr: 'الذاكرة العشوائية' },
  { key: 'storage', labelEn: 'Storage (NVMe / SATA)', labelAr: 'التخزين' },
  { key: 'psu', labelEn: 'Power Supply (PSU)', labelAr: 'مزود الطاقة' },
  { key: 'case', labelEn: 'Case', labelAr: 'الصندوق' },
  { key: 'cooling', labelEn: 'Cooling', labelAr: 'التبريد' },
  { key: 'accessory', labelEn: 'Monitor / Accessories', labelAr: 'الشاشة والملحقات' },
];

export function HardwarePage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const [exploded, setExploded] = useState(true);
  const [selectedPart, setSelectedPart] = useState<RigComponentId | null>('cpu');
  const [activePresetId, setActivePresetId] = useState<string>('gaming-1440p');

  const { data } = useQuery({ queryKey: ['pc-components'], queryFn: fetchPCComponentsWithFallback });
  const components = data?.components ?? [];

  const [selection, setSelection] = useState<Record<PCComponentSpec['category'], string>>({
    cpu: 'cpu-r7-7800x3d',
    motherboard: 'mb-b650-tomahawk',
    gpu: 'gpu-rtx-4070-super',
    ram: 'ram-32gb-ddr5',
    storage: 'ssd-2tb-nvme',
    psu: 'psu-850w-gold',
    case: 'case-airflow-atx',
    cooling: 'cool-240-aio',
    accessory: 'acc-1440p-180',
  });

  const [shareCode, setShareCode] = useState<string | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqNotes, setReqNotes] = useState('');
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);

  useEffect(() => {
    if (components.length === 0) return;
    setSelection((prev) => {
      const next = { ...prev };
      for (const cat of CATEGORIES) {
        const list = components.filter((c) => c.category === cat.key);
        if (list.length > 0 && !list.some((c) => c.id === next[cat.key])) {
          next[cat.key] = list[0].id;
        }
      }
      return next;
    });
  }, [components]);

  const byId = useMemo(() => {
    const map = new Map<string, PCComponentSpec>();
    for (const c of components) map.set(c.id, c);
    return map;
  }, [components]);

  const compatibility = useMemo(
    () =>
      validatePCCompatibility({
        cpu: byId.get(selection.cpu),
        motherboard: byId.get(selection.motherboard),
        gpu: byId.get(selection.gpu),
        ram: byId.get(selection.ram),
        storage: byId.get(selection.storage),
        psu: byId.get(selection.psu),
        case: byId.get(selection.case),
        cooling: byId.get(selection.cooling),
        accessory: byId.get(selection.accessory),
      }),
    [byId, selection],
  );

  const loadPreset = (presetId: string) => {
    const preset = PC_BUILD_CATEGORIES.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(presetId);
    setSelection({ ...preset.selection });
    document.getElementById('builder')?.scrollIntoView({ behavior: 'smooth' });
  };

  const downloadJson = () => {
    const payload = {
      generatedBy: 'EMAD CODER — Interactive PC Builder',
      exportedAt: new Date().toISOString(),
      preset: activePresetId,
      selectedComponents: CATEGORIES.map((cat) => ({
        category: cat.labelEn,
        component: byId.get(selection[cat.key])?.name ?? selection[cat.key],
      })),
      compatibility,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emadcoder-pc-build-${activePresetId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveConfig = async (requestBuildQuote: boolean) => {
    setSubmitMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; shareCode: string }>('/api/v1/pc-configurations', {
        method: 'POST',
        body: JSON.stringify({
          components: {
            cpuId: selection.cpu,
            motherboardId: selection.motherboard,
            gpuId: selection.gpu,
            ramId: selection.ram,
            storageId: selection.storage,
            psuId: selection.psu,
            caseId: selection.case,
            coolingId: selection.cooling,
          },
          requestBuildQuote,
          ...(requestBuildQuote ? { name: reqName, email: reqEmail, notes: reqNotes } : {}),
        }),
      });
      setShareCode(res.shareCode);
      setSubmitMsg(
        requestBuildQuote
          ? isAr
            ? `تم حفظ التجميعة وإرسال طلبك! كود المشاركة: ${res.shareCode}`
            : `Build request submitted! Share code: ${res.shareCode}`
          : isAr
            ? `تم حفظ التجميعة! كود المشاركة: ${res.shareCode}`
            : `Configuration saved! Share code: ${res.shareCode}`,
      );
      if (requestBuildQuote) setQuoteOpen(false);
    } catch {
      const localCode = Math.random().toString(36).slice(2, 10).toUpperCase();
      setShareCode(localCode);
      setSubmitMsg(
        isAr
          ? `تم إنشاء كود محلي (${localCode}) — يمكنك تنزيل ملف JSON للمشاركة.`
          : `Standalone preview mode: generated local code (${localCode}). Use "Download Config" to export JSON.`,
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6">
      {/* 1. Hardware Architecture Exploded 3D View */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
              HARDWARE ARCHITECTURE
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-5xl">
              {isAr ? 'تجميع الكمبيوتر ومعمارية الهاردوير' : 'PC Building & Hardware Lab'}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setExploded(!exploded)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#377DFF]/50 bg-[#377DFF]/10 px-4 py-2 font-mono-tech text-xs font-semibold text-[#377DFF]"
          >
            <Layers className="h-4 w-4" />
            <span>{exploded ? (isAr ? 'تجميع المجسم' : 'Assemble View') : isAr ? 'عرض مفكك' : 'Exploded View'}</span>
          </button>
        </div>

        <SceneContainer
          className="h-[360px] w-full"
          ariaLabel="Exploded Hardware Architecture 3D View"
          fallback={
            <div className="surface-panel flex h-full items-center justify-center rounded-xl p-6 text-sm">
              10 years of practical experience in PC building, component compatibility, OS deployment, and upgrades.
            </div>
          }
        >
          <HeroRigScene exploded={exploded} selectedPart={selectedPart} onSelectPart={setSelectedPart} />
        </SceneContainer>
      </section>

      {/* 2. 8 PC Build Categories (Example Configurations) */}
      <section className="space-y-6 border-t border-[var(--border-subtle)] pt-12">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[#F59E0B]">
            EXAMPLE BUILD CATEGORIES
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            {isAr ? 'فئات تجميع الأجهزة المقترحة' : 'Choose a Starting Build Category'}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {isAr
              ? 'ملاحظة: هذه فئات تجميع استرشادية وليست ادعاءً لتجميعات عملاء سابقة.'
              : 'Example reference configurations only — not claims of previously completed customer builds, prices, or FPS benchmarks.'}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PC_BUILD_CATEGORIES.map((cat) => {
            const active = activePresetId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => loadPreset(cat.id)}
                className={`group flex flex-col justify-between rounded-xl border p-5 text-left transition ${
                  active
                    ? 'border-[#377DFF] bg-[#377DFF]/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 hover:border-[#377DFF]/60'
                }`}
              >
                <div>
                  <span
                    className="inline-block h-1.5 w-10 rounded-full"
                    style={{ backgroundColor: cat.accentColor }}
                  />
                  <h3 className="mt-3 font-display text-lg font-bold">
                    {isAr ? cat.titleAr : cat.titleEn}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {isAr ? cat.summaryAr : cat.summaryEn}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {cat.highlights.map((h) => (
                    <span
                      key={h}
                      className="rounded border border-[var(--border-subtle)] px-2 py-0.5 font-mono-tech text-[10px] text-[var(--text-muted)]"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Interactive Virtual PC Builder (9 Slots + Full Validation) */}
      <section id="builder" className="space-y-8 border-t border-[var(--border-subtle)] pt-12">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
            VIRTUAL PC CONFIGURATOR
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold">
            {isAr ? 'مُجمّع الكمبيوتر التفاعلي المتقدم' : 'Interactive PC Builder'}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {isAr
              ? 'فحص شامل للمقبس، BIOS، نوع وسعة الرام، طول كرت الشاشة، حجم الردياتير، منافذ التخزين، وطاقة الـ PSU.'
              : 'Checks CPU socket, BIOS notes, DDR4/DDR5 & max RAM, GPU mm clearance, radiator mm clearance, storage slots, and PSU headroom.'}
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <SceneContainer
              className="h-[340px] w-full"
              ariaLabel="Interactive 3D PC Builder Preview"
              fallback={
                <div className="surface-panel flex h-full items-center justify-center rounded-xl p-6 text-sm">
                  {compatibility.compatible ? 'Configuration Compatible' : 'Compatibility Issues Detected'}
                </div>
              }
            >
              <PCBuilderScene
                compatible={compatibility.compatible}
                isCompactCase={selection.case.includes('compact')}
                isAioCooler={selection.cooling.includes('aio')}
                gpuBrandColor={selection.gpu.includes('rx') ? '#EF4444' : '#10B981'}
              />
            </SceneContainer>

            {/* Compatibility Validation Report */}
            <div
              className={`rounded-xl border p-4 ${
                compatibility.compatible
                  ? 'border-[#10B981]/40 bg-[#10B981]/10'
                  : 'border-[#EF4444]/40 bg-[#EF4444]/10'
              }`}
            >
              <div className="flex items-center gap-2 font-display text-sm font-bold">
                {compatibility.compatible ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                    <span>{isAr ? 'جميع القطع متوافقة' : 'All Selected Parts Compatible'}</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
                    <span>{isAr ? 'تم اكتشاف تعارضات' : 'Compatibility Errors Detected'}</span>
                  </>
                )}
              </div>
              <p className="mt-1 font-mono-tech text-xs text-[var(--text-secondary)]">
                Est. Load: ~{compatibility.estimatedTdpWatts}W · Recommended PSU: {compatibility.recommendedPsuWatts}W+
              </p>
              {compatibility.issues.length > 0 && (
                <ul className="mt-2.5 space-y-1.5 text-xs">
                  {compatibility.issues.map((issue) => (
                    <li
                      key={issue.code}
                      className={issue.severity === 'error' ? 'text-[#FCA5A5]' : 'text-[#FCD34D]'}
                    >
                      • [{issue.severity.toUpperCase()}] {isAr ? issue.messageAr : issue.messageEn}
                    </li>
                  ))}
                </ul>
              )}
              {compatibility.recommendations.length > 0 && (
                <div className="mt-3 border-t border-white/10 pt-2.5 text-xs text-[var(--text-secondary)]">
                  <p className="mb-1 inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase text-[#38BDF8]">
                    <Lightbulb className="h-3 w-3" /> Recommendations
                  </p>
                  {compatibility.recommendations.map((rec, i) => (
                    <p key={i}>• {isAr ? rec.ar : rec.en}</p>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={downloadJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold hover:border-[#377DFF]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isAr ? 'تنزيل التجميعة JSON' : 'Download Config'}</span>
              </button>
              <button
                type="button"
                onClick={() => saveConfig(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold hover:border-[#377DFF]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{isAr ? 'حفظ ومشاركة' : 'Share Build'}</span>
              </button>
              <button
                type="button"
                onClick={() => setQuoteOpen(!quoteOpen)}
                className="rounded-lg bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5390FF]"
              >
                {isAr ? 'طلب تجميع مخصص' : 'Request Custom Build'}
              </button>
            </div>

            {shareCode && <p className="font-mono-tech text-xs text-[#377DFF]">Build Code: {shareCode}</p>}
            {submitMsg && <p className="text-xs text-[#10B981]">{submitMsg}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {CATEGORIES.map((cat) => {
              const options = components.filter((c) => c.category === cat.key);
              const current = byId.get(selection[cat.key]);
              const selectId = `pc-select-${cat.key}`;
              return (
                <div key={cat.key} className="surface-panel rounded-xl p-4">
                  <label htmlFor={selectId} className="block font-mono-tech text-xs uppercase text-[#377DFF]">
                    {isAr ? cat.labelAr : cat.labelEn}
                  </label>
                  <select
                    id={selectId}
                    name={selectId}
                    value={selection[cat.key]}
                    onChange={(e) => setSelection((prev) => ({ ...prev, [cat.key]: e.target.value }))}
                    className="mt-2 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm focus:border-[#377DFF] focus:outline-none"
                  >
                    {options.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.name}
                      </option>
                    ))}
                  </select>
                  {current && (
                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      {isAr ? current.descriptionAr : current.descriptionEn}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {quoteOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveConfig(true);
            }}
            className="surface-panel space-y-4 rounded-xl p-6"
          >
            <h3 className="font-display text-lg font-bold">
              {isAr ? 'إرسال طلب التجميعة لعماد' : 'Submit Custom PC Build Request'}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                id="pc-req-name"
                name="name"
                type="text"
                required
                value={reqName}
                onChange={(e) => setReqName(e.target.value)}
                placeholder={isAr ? 'الاسم' : 'Your Name'}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              />
              <input
                id="pc-req-email"
                name="email"
                type="email"
                required
                value={reqEmail}
                onChange={(e) => setReqEmail(e.target.value)}
                placeholder={isAr ? 'البريد الإلكتروني' : 'Your Email'}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              />
            </div>
            <textarea
              id="pc-req-notes"
              name="notes"
              rows={3}
              value={reqNotes}
              onChange={(e) => setReqNotes(e.target.value)}
              placeholder={isAr ? 'ملاحظات إضافية...' : 'Usage goals, preferred brands, or notes...'}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#377DFF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#5390FF]"
            >
              {isAr ? 'إرسال الطلب' : 'Send Build Request'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
