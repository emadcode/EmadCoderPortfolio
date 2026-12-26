import type { LaptopGalleryAngle, LaptopGalleryItem } from '@emadcoder/shared';
import { Box, Image as ImageIcon, Maximize2, X, ZoomIn } from 'lucide-react';
import { useEffect, useState } from 'react';

const ANGLE_META: Array<{ id: LaptopGalleryAngle; en: string; ar: string }> = [
  { id: 'overview', en: 'Overview', ar: 'عامة' },
  { id: 'front', en: 'Front', ar: 'أمامية' },
  { id: 'side', en: 'Side', ar: 'جانبية' },
  { id: 'rear', en: 'Rear', ar: 'خلفية' },
  { id: 'ports', en: 'Ports', ar: 'المنافذ' },
];

export interface ProductGalleryViewerProps {
  title: string;
  items: LaptopGalleryItem[];
  isAr: boolean;
  photoTypeLabel?: string;
  sourceName?: string;
  sourceNote?: string;
  verifiedDate?: string;
  aspectClass?: string;
  onJumpTo3DPreset?: (preset: 'ports' | 'cooling') => void;
}

export function ProductGalleryViewer({
  title,
  items,
  isAr,
  photoTypeLabel,
  sourceName,
  sourceNote,
  verifiedDate,
  aspectClass = 'h-[360px] sm:h-[440px]',
  onJumpTo3DPreset,
}: ProductGalleryViewerProps) {
  const baseUrl = import.meta.env.BASE_URL;
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const safeItems: LaptopGalleryItem[] =
    items.length > 0
      ? items
      : [];

  const activeItem = safeItems[activeIdx] ?? safeItems[0];
  const availableAngles = new Set<LaptopGalleryAngle>(safeItems.map((i) => i.angle));
  const missingCloseUps = (['front', 'side', 'rear', 'ports'] as LaptopGalleryAngle[]).some(
    (a) => !availableAngles.has(a),
  );

  // Reset viewer state when product gallery changes
  useEffect(() => {
    setActiveIdx(0);
    setZoomed(false);
    setLightboxOpen(false);
    setImgError(false);
    setRetryTick(0);
  }, [title, activeItem?.url]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  const resolvedUrl = activeItem
    ? `${baseUrl}${activeItem.url.replace(/^\//, '')}${retryTick > 0 ? `?r=${retryTick}` : ''}`
    : '';

  return (
    <div className="bg-[var(--bg-primary)]">
      {/* Main Studio Image Frame */}
      <div className={`relative w-full overflow-hidden bg-[var(--studio-bg)] ${aspectClass}`}>
        {!activeItem || imgError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
            <ImageIcon className="h-8 w-8 text-[var(--text-muted)]" aria-hidden="true" />
            <p className="text-xs text-[var(--text-secondary)]">
              {isAr ? 'تعذر تحميل صورة المنتج.' : 'Could not load product image.'}
            </p>
            {activeItem && (
              <button
                type="button"
                onClick={() => {
                  setImgError(false);
                  setRetryTick((t) => t + 1);
                }}
                className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                {isAr ? 'إعادة المحاولة' : 'Retry image'}
              </button>
            )}
          </div>
        ) : (
          <img
            key={`${resolvedUrl}-${activeIdx}`}
            src={resolvedUrl}
            alt={isAr ? activeItem.captionAr : activeItem.captionEn || title}
            loading="eager"
            decoding="async"
            onError={() => setImgError(true)}
            onClick={() => setZoomed((z) => !z)}
            className={`h-full w-full object-cover transition-transform duration-300 ${
              zoomed ? 'scale-[1.75] cursor-zoom-out' : 'scale-100 cursor-zoom-in'
            }`}
          />
        )}

        {photoTypeLabel && (
          <span className="pointer-events-none absolute start-3 top-3 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-surface)]/92 px-2.5 py-1 font-mono-tech text-[10px] font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur">
            {photoTypeLabel}
          </span>
        )}

        {activeItem && !imgError && (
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
              onClick={() => setLightboxOpen(true)}
              aria-label={isAr ? 'عرض بالدقة الكاملة' : 'Open full-resolution lightbox'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-black/70 text-white backdrop-blur transition hover:bg-black/85"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Angle Chips (honest availability indicator — never fabricates missing close-ups) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--bg-elevated)] px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={isAr ? 'زوايا التصوير' : 'Gallery angles'}>
          {ANGLE_META.map((ang) => {
            const foundIdx = safeItems.findIndex((item) => item.angle === ang.id);
            const hasPhoto = foundIdx >= 0;
            const isActive = hasPhoto && foundIdx === activeIdx;
            return (
              <button
                key={ang.id}
                type="button"
                disabled={!hasPhoto}
                title={
                  hasPhoto
                    ? isAr
                      ? ang.ar
                      : ang.en
                    : isAr
                      ? `لا تتوفر صورة ${ang.ar} موثقة لهذا الموديل`
                      : `Verified ${ang.en.toLowerCase()} close-up unavailable for this SKU`
                }
                onClick={() => {
                  if (!hasPhoto) return;
                  setActiveIdx(foundIdx);
                  setZoomed(false);
                }}
                className={`rounded-md border px-2 py-0.5 font-mono-tech text-[10px] font-medium transition ${
                  !hasPhoto
                    ? 'cursor-not-allowed border-[var(--hairline)] text-[var(--text-muted)] opacity-55'
                    : isActive
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
              >
                {isAr ? ang.ar : ang.en}
              </button>
            );
          })}
        </div>

        {missingCloseUps && onJumpTo3DPreset && (
          <button
            type="button"
            onClick={() => onJumpTo3DPreset('ports')}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono-tech text-[10px] font-medium text-[var(--accent-text)] transition hover:border-[var(--accent)]"
          >
            <Box className="h-3 w-3" aria-hidden="true" />
            <span>{isAr ? 'افحص المنافذ بـ 3D تقريبي' : 'Inspect Ports (Approx. 3D)'}</span>
          </button>
        )}
      </div>

      {/* Caption, Source & Verification Date Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--bg-surface)] px-4 py-2 font-mono-tech text-[10px] text-[var(--text-muted)]">
        <span className="min-w-0">
          {sourceNote || (activeItem ? (isAr ? activeItem.captionAr : activeItem.captionEn) : '')}
        </span>
        <span className="shrink-0">
          {[sourceName, verifiedDate ? `${isAr ? 'تم التحقق' : 'Verified'} ${verifiedDate}` : null]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>

      {missingCloseUps && (
        <p className="border-t border-[var(--hairline)] bg-[var(--bg-elevated)]/55 px-4 py-1.5 text-[11px] text-[var(--text-secondary)]">
          {isAr
            ? 'صور الزوايا الأمامية والجانبية والخلفية والمنافذ غير متوفرة محلياً لهذا الطراز — راجع صفحة الشركة المصنّعة أو وضع المعاينة 3D التقريبية.'
            : 'Verified front, side, rear, and port close-up photos are unavailable locally for this SKU — see the official manufacturer page or approximate 3D view where enabled.'}
        </p>
      )}

      {/* Full-Resolution Lightbox Modal */}
      {lightboxOpen && activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/88 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label={isAr ? 'إغلاق المعاينة' : 'Close full-resolution preview'}
              className="absolute end-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/75 text-white hover:bg-[var(--accent)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <img
              src={resolvedUrl}
              alt={isAr ? activeItem.captionAr : activeItem.captionEn || title}
              className="max-h-[82vh] w-full bg-[var(--studio-bg)] object-contain"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
              <span>{title}</span>
              <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                {[isAr ? activeItem.captionAr : activeItem.captionEn, verifiedDate]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
