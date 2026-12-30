import { laptopPhotos } from '../lib/laptopPhotos.js';
import type { LaptopGalleryAngle, LaptopGalleryItem } from '@emadcoder/shared';
import { Box, Maximize2, X, ZoomIn } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { laptopCatalogRenderPath } from '../lib/laptopCatalogRenders.js';
import { LaptopStudioCard } from './LaptopStudioCard.js';

const ANGLE_META: Array<{ id: LaptopGalleryAngle; en: string; ar: string }> = [
  { id: 'overview', en: 'Overview', ar: 'عامة' },
  { id: 'front', en: 'Front', ar: 'أمامية' },
  { id: 'rear', en: 'Rear', ar: 'خلفية' },
  { id: 'left', en: 'Left', ar: 'يسار' },
  { id: 'right', en: 'Right', ar: 'يمين' },
  { id: 'keyboard', en: 'Keyboard', ar: 'الكيبورد' },
  { id: 'display', en: 'Display', ar: 'الشاشة' },
  { id: 'bottom', en: 'Bottom', ar: 'السفلي' },
  { id: 'internals', en: 'Internals', ar: 'الداخلي' },
  { id: 'cooling', en: 'Cooling', ar: 'التبريد' },
  { id: 'ports', en: 'Ports', ar: 'المنافذ' },
  { id: 'charger', en: 'Charger', ar: 'الشاحن' },
];

export interface ProductGalleryViewerProps {
  title: string;
  renderModelId?: string;
  items: LaptopGalleryItem[];
  isAr: boolean;
  photoTypeLabel?: string;
  sourceName?: string;
  sourceNote?: string;
  verifiedDate?: string;
  aspectClass?: string;
  manufacturerUrl?: string;
  studioFallback?: {
    brand: string;
    productFamily?: string;
    releaseYear?: number;
    name: string;
    modelNumber: string;
    category: string;
    screenInches: number;
    cpu: string;
    gpu: string;
    fanCount?: 0 | 1 | 2 | 3;
    accentColor: string;
    chassisColorHex?: string;
    availableColors?: string[];
  };
  onJumpTo3DPreset?: (preset: 'ports' | 'cooling') => void;
}

export function ProductGalleryViewer({
  title,
  renderModelId,
  items,
  isAr,
  photoTypeLabel,
  sourceName,
  sourceNote,
  verifiedDate,
  aspectClass = 'h-[360px] sm:h-[440px]',
  manufacturerUrl,
  studioFallback,
  onJumpTo3DPreset,
}: ProductGalleryViewerProps) {
  const baseUrl = import.meta.env.BASE_URL;
  const [selectedAngle, setSelectedAngle] = useState<LaptopGalleryAngle>('overview');
  const [zoomed, setZoomed] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const closeViewer = () => {
    setLightboxOpen(false);
    requestAnimationFrame(() => opener.current?.focus({preventScroll:true}));
  };
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [renderFailed, setRenderFailed] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const officialSheet = 'https://psref.lenovo.com/syspool/Sys/PDF/LOQ/LOQ_15IRX9/LOQ_15IRX9_Spec.PDF#page=8';
  const [showSheet, setShowSheet] = useState(false);
  const real = laptopPhotos[renderModelId ?? ''];
  const photoItem = items.find(i => i.angle === selectedAngle && i.isExactSku) ?? (selectedAngle === 'overview' && real ? {...real,angle:'overview' as const,isExactSku:false,license:'CC0'} :
    items.find((i) => i.angle === selectedAngle) ??
    (selectedAngle === 'overview' ? items[0] : undefined));

  useEffect(() => {
    setShowSheet(false);
    setSelectedAngle('overview');
    setZoomed(false);
    setLightboxOpen(false);
    setImgError(false);
    setRetryTick(0);
    setRenderFailed(false);
  }, [title]);

  useEffect(() => {
    setZoomed(false);
    setImgError(false);
  }, [selectedAngle]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeViewer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  const renderPath = laptopCatalogRenderPath(renderModelId);
  const showRender = selectedAngle === 'overview' && Boolean(renderPath) && !renderFailed && ((!real && !photoItem?.isExactSku) || imgError);
  const renderItem: LaptopGalleryItem | undefined = showRender && renderPath ? {
    url: renderPath, angle: 'overview', isExactSku: false,
    captionEn: 'Reference-based 3D studio render of this model — not an OEM photograph.',
    captionAr: 'رندر استوديو ثلاثي الأبعاد مرجعي لهذا الموديل — ليس صورة أصلية من المصنع.',
    sourceName: 'EmadCoder', license: 'Original reference-based geometry (MIT)',
  } : undefined;
  const activeItem = renderItem ?? photoItem;
  const resolvedUrl = activeItem
    ? activeItem.url.startsWith('http') || activeItem.url.startsWith('/api/')
      ? activeItem.url
      : `${baseUrl}${activeItem.url.replace(/^\//, '')}${retryTick > 0 ? `?r=${retryTick}` : ''}`
    : '';

  const showImage = Boolean(activeItem && (showRender || !imgError));

  return (
    <div className="ec-gallery bg-[var(--bg-primary)]">
      {renderModelId === 'lap-loq-15irx9' && (
        <div className="border-b border-[var(--hairline)]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
            <button type="button" aria-expanded={showSheet} onClick={() => setShowSheet(v => !v)}
              className="min-h-11 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white">
              {showSheet ? (isAr ? 'إغلاق الصور' : 'Close images') : (isAr ? 'صور Lenovo الرسمية للموديل' : 'Official Lenovo model images')}
            </button>
            <a href={officialSheet} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm underline">
              {isAr ? 'فتح صفحة ٨ في نافذة جديدة' : 'Open page 8 separately'} ↗
            </a>
          </div>
          {showSheet && <iframe src={officialSheet + '&zoom=page-fit'} referrerPolicy="no-referrer" title={isAr ? 'صور Lenovo LOQ 15IRX9 من الشركة' : 'Lenovo LOQ 15IRX9 product sheet'} className="h-[65vh] w-full border-0" />}
        </div>
      )}
      {/* Main Studio Image / Per-Model Elevation Frame */}
      <div className={`relative w-full overflow-hidden bg-[var(--studio-bg)] ${aspectClass}`}>
        {showImage ? (
          <img
            key={`${resolvedUrl}-${selectedAngle}`}
            src={resolvedUrl}
            alt={isAr ? activeItem!.captionAr : activeItem!.captionEn || title}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            onError={() => showRender ? setRenderFailed(true) : setImgError(true)}
            onClick={() => setZoomed((z) => !z)}
            onLoad={event=>{
              const image=event.currentTarget;
              if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
                image.animate([{opacity:0.35},{opacity:1}],{duration:160,easing:'ease-out'});
            }}
            className={`h-full w-full object-contain transition-transform duration-200 ${
              zoomed ? 'scale-[1.75] cursor-zoom-out' : 'scale-100 cursor-zoom-in'
            }`}
          />
        ) : studioFallback ? (
          <LaptopStudioCard
            {...studioFallback}
            angle={selectedAngle}
            manufacturerUrl={manufacturerUrl}
            isAr={isAr}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-xs text-[var(--text-secondary)]">
              {isAr ? 'الصورة الرسمية غير متوفرة محلياً لهذه الزاوية.' : 'Official photography unavailable locally for this angle.'}
            </p>
            {activeItem && imgError && (
              <button
                type="button"
                onClick={() => {
                  setImgError(false);
                  setRetryTick((t) => t + 1);
                }}
                className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                {isAr ? 'إعادة المحاولة' : 'Retry image'}
              </button>
            )}
          </div>
        )}

        {(photoTypeLabel || showRender) && showImage && (
          <span className="pointer-events-none absolute start-3 top-3 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-surface)]/92 px-2.5 py-1 text-[10px] font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur">
            {showRender ? (isAr ? 'رندر 3D مرجعي' : 'Reference 3D render') : activeItem?.isExactSku ? (isAr ? 'صورة SKU مطابقة' : 'Exact SKU photo') : (isAr ? 'صورة مرجعية للسلسلة' : 'Family reference')}
          </span>
        )}

        {showImage && (
          <div className="absolute bottom-3 end-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? (isAr ? 'إلغاء التكبير' : 'Reset zoom') : isAr ? 'تكبير الصورة' : 'Zoom image'}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/20 bg-black/70 px-2.5 text-[11px] font-medium text-white backdrop-blur transition hover:bg-black/85"
            >
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{zoomed ? '1×' : '1.75×'}</span>
            </button>
            <button
              type="button"
              ref={opener}
              onClick={() => setLightboxOpen(true)}
              aria-label={isAr ? 'عرض بالدقة الكاملة' : 'Open full-resolution lightbox'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-black/70 text-white backdrop-blur transition hover:bg-black/85"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {manufacturerUrl && renderModelId && renderModelId !== 'lap-loq-15irx9' && <a className="flex min-h-11 items-center px-4 text-sm underline" target="_blank" rel="noopener noreferrer" href={manufacturerUrl}>{isAr ? 'صفحة الموديل لدى الشركة' : 'Manufacturer model page'} ↗</a>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--bg-elevated)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label={isAr ? 'زوايا التصوير' : 'Gallery angles'}>
          {ANGLE_META.map((ang) => {
            const hasPhoto = (ang.id === 'overview' && Boolean(renderPath)) || items.some((item) => item.angle === ang.id);
            if (!hasPhoto) return null;
            const isActive = selectedAngle === ang.id;
            return (
              <button
                key={ang.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedAngle(ang.id)}
                className={`min-h-11 rounded-md border px-3 py-2 text-xs font-medium transition ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : hasPhoto
                      ? 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                      : 'border-[var(--hairline)] text-[var(--text-muted)] hover:border-[var(--hairline-strong)] hover:text-[var(--text-secondary)]'
                }`}
              >
                {isAr ? ang.ar : ang.en}
                {hasPhoto && !isActive && <span className="ms-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />}
              </button>
            );
          })}
        </div>

        {onJumpTo3DPreset && (
          <button
            type="button"
            onClick={() => onJumpTo3DPreset(selectedAngle === 'cooling' ? 'cooling' : 'ports')}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium text-[var(--accent-text)] transition hover:border-[var(--accent)]"
          >
            <Box className="h-3 w-3" aria-hidden="true" />
            <span>{isAr ? 'فحص 3D تقريبي' : 'Inspect 3D'}</span>
          </button>
        )}
      </div>

      {/* Source, License & Verification Date Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--bg-surface)] px-4 py-2 text-[10px] text-[var(--text-muted)]">
        <span className="min-w-0">
          {activeItem
            ? `${isAr ? activeItem.captionAr : activeItem.captionEn}${activeItem.license ? ` · ${activeItem.license}` : ''}`
            : sourceNote || (isAr ? 'الصور الرسمية قيد الإضافة من الشركة المصنعة.' : 'Official OEM photography pending.')}
        </span>
        <span className="shrink-0">
          {[activeItem?.sourceName || sourceName, verifiedDate ? `${isAr ? 'تم التحقق' : 'Verified'} ${verifiedDate}` : null]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>

      {lightboxOpen && activeItem && (
        <dialog
          ref={node=>{if(node&&!node.open)node.showModal()}}
          onCancel={closeViewer}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={closeViewer}
          className="fixed inset-0 m-0 h-dvh w-screen max-h-none max-w-none border-0 z-50 flex items-center justify-center bg-black/88 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={closeViewer}
            aria-label={isAr?'إغلاق الصورة':'Close lightbox'}
            className="absolute end-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <img
            src={resolvedUrl}
            alt={title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
          />
        </dialog>
      )}
    </div>
  );
}
