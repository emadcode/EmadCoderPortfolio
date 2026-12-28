import type { LaptopGalleryAngle, LaptopGalleryItem } from '@emadcoder/shared';
import { ArrowUpRight, Box, ChevronLeft, ChevronRight, Maximize2, X, ZoomIn } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { galleryAssetUrl, officialGalleryUrl, verifiedLaptopPhotos } from '../lib/productGallery.js';

const ANGLES: Record<LaptopGalleryAngle, [string, string]> = {
  overview: ['Overview', 'عامة'], front: ['Front', 'أمامية'], rear: ['Rear', 'خلفية'],
  left: ['Left', 'يسار'], right: ['Right', 'يمين'], side: ['Side', 'جانبية'],
  keyboard: ['Keyboard', 'الكيبورد'], display: ['Display', 'الشاشة'],
  bottom: ['Bottom', 'السفلي'], internals: ['Internals', 'الداخلي'],
  cooling: ['Cooling', 'التبريد'], ports: ['Ports', 'المنافذ'], charger: ['Charger', 'الشاحن'],
};

export interface ProductGalleryViewerProps {
  title: string;
  items: LaptopGalleryItem[];
  referenceImages?: LaptopGalleryItem[];
  isAr: boolean;
  photoTypeLabel?: string;
  sourceName?: string;
  sourceNote?: string;
  verifiedDate?: string;
  aspectClass?: string;
  manufacturerUrl?: string;
  studioFallback?: {
    brand: string; name: string; modelNumber: string; category: string;
    screenInches: number; cpu: string; gpu: string; fanCount?: 0 | 1 | 2; accentColor: string;
  };
  onJumpTo3DPreset?: (preset: 'ports' | 'cooling') => void;
}

export function ProductGalleryViewer({
  title, items, referenceImages, isAr, photoTypeLabel, sourceName, sourceNote, verifiedDate,
  aspectClass = 'aspect-[4/3] sm:aspect-[16/10]', manufacturerUrl, studioFallback, onJumpTo3DPreset,
}: ProductGalleryViewerProps) {
  const photos = useMemo(() => [...(studioFallback ? verifiedLaptopPhotos(items) : items.filter(i => Boolean(i.url))), ...(referenceImages ?? [])], [items, studioFallback, referenceImages]);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const startX = useRef<number | null>(null);
  const active = photos[index] ?? photos[0];
  const url = active ? galleryAssetUrl(active.url, import.meta.env.BASE_URL) : '';
  const showImage = Boolean(active && failed !== url);
  const select = (next: number) => {
    if (!photos.length) return;
    setIndex((next + photos.length) % photos.length);
    setZoomed(false);
    setFailed(null);
  };
  useEffect(() => { setIndex(0); setFailed(null); setZoomed(false); setLightboxOpen(false); }, [title]);
  useEffect(() => {
    const d = dialogRef.current;
    if (lightboxOpen && d && !d.open) d.showModal();
    if (!lightboxOpen && d?.open) d.close();
  }, [lightboxOpen]);
  const caption = active ? (isAr ? active.captionAr : active.captionEn) : '';
  const galleryLink = manufacturerUrl ? officialGalleryUrl(manufacturerUrl) : undefined;
  const isReference = referenceImages?.some(image => image.url === active?.url);
  const label = isReference ? (isAr ? 'تصور 3D — ليس صورة حقيقية' : '3D render — not a photograph') : active?.isExactSku ? (isAr ? 'صورة الموديل المطابق' : 'Exact SKU photo')
    : studioFallback ? (isAr ? 'صورة الجهاز؛ قد تختلف النسخة' : 'Model photo; configuration may vary') : photoTypeLabel;
  return (
    <section className="bg-[var(--bg-primary)]" aria-label={isAr ? 'معرض صور الجهاز' : 'Product gallery'}>
      {showImage ? (
        <div className={`relative overflow-hidden bg-[var(--studio-bg)] ${aspectClass}`}
          onTouchStart={e => { startX.current = e.touches[0].clientX; }}
          onTouchEnd={e => {
            if (startX.current === null) return;
            const delta = e.changedTouches[0].clientX - startX.current;
            startX.current = null;
            if (Math.abs(delta) > 55 && photos.length > 1) select(index + ((delta < 0) !== isAr ? 1 : -1));
          }}>
          <img key={url} src={url} alt={caption || title} decoding="async" onError={() => { const fallbackIndex = photos.findIndex(photo => referenceImages?.some(image => image.url === photo.url)); if (!isReference && fallbackIndex >= 0) select(fallbackIndex); else setFailed(url); }}
            className={`h-full w-full object-contain p-3 motion-safe:transition-transform ${zoomed ? 'scale-[1.6]' : ''}`} />
          {label && <span className="absolute start-3 top-3 rounded bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)]">{label}</span>}
          <div className="absolute bottom-3 end-3 flex gap-2">
            <button type="button" onClick={() => setZoomed(v => !v)} aria-pressed={zoomed}
              aria-label={isAr ? 'تكبير الصورة' : 'Zoom photo'} className="grid size-11 place-items-center rounded-lg bg-black/75 text-white"><ZoomIn size={20}/></button>
            <button ref={openerRef} type="button" onClick={() => setLightboxOpen(true)} aria-label={isAr ? 'عرض ملء الشاشة' : 'View fullscreen'}
              className="grid size-11 place-items-center rounded-lg bg-black/75 text-white"><Maximize2 size={20}/></button>
          </div>
        </div>
      ) : (
        <div className="flex min-h-48 flex-col items-start justify-center gap-3 border-b border-[var(--hairline)] px-5 py-7 sm:px-8">
          <h3 className="text-lg font-semibold text-[var(--text-primary)]">{title}</h3>
          <p className="max-w-md text-sm leading-relaxed text-[var(--text-secondary)]" role="status">
            {failed === url && url ? (isAr ? 'تعذر تحميل الصورة.' : 'The photo could not be loaded.')
              : (isAr ? 'لا توجد صور مرخّصة لهذا الموديل في المعرض بعد. افتح صفحة الشركة لمشاهدة الصور الفعلية.' : 'Licensed photographs are not available for this model yet. View the actual product on the manufacturer’s website.')}
          </p>
          {galleryLink && <a href={galleryLink} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--accent)] px-4 text-sm font-semibold text-white">{isAr ? 'صور الشركة الرسمية' : 'Official product gallery'} <ArrowUpRight size={16}/></a>}
          {failed === url && url && <button type="button" onClick={() => setFailed(null)} className="min-h-11 text-sm underline">{isAr ? 'إعادة التحميل' : 'Retry photo'}</button>}
        </div>
      )}
      {(photos.length > 0 || onJumpTo3DPreset) && <div className="flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] p-3">
        {photos.map((photo,i) => <button key={`${photo.url}-${i}`} type="button" aria-pressed={index === i} onClick={() => select(i)}
          className={`flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm ${index===i ? 'border-[var(--accent)] text-[var(--accent-text)]' : 'border-[var(--hairline)] text-[var(--text-secondary)]'}`}>
          <img src={galleryAssetUrl(photo.url, import.meta.env.BASE_URL)} alt="" loading="lazy" decoding="async" className="h-8 w-10 object-contain"/>
          {referenceImages?.some(image => image.url === photo.url) && '3D · '}{ANGLES[photo.angle]?.[isAr ? 1 : 0] ?? photo.angle}
          {photos.filter(p => p.angle === photo.angle).length > 1 && ` ${i+1}`}
        </button>)}
        {onJumpTo3DPreset && <button type="button" onClick={() => onJumpTo3DPreset(active?.angle === 'cooling' ? 'cooling' : 'ports')}
          className="ms-auto inline-flex min-h-11 items-center gap-2 rounded-md border border-[var(--hairline-strong)] px-3 text-sm text-[var(--accent-text)]"><Box size={16}/>{isAr ? 'فحص 3D تقريبي' : 'Educational 3D inspection'}</button>}
      </div>}
      <div className="space-y-2 border-t border-[var(--hairline)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
        {active && <p>{caption}{active.sourceName ? ` · ${active.sourceName}` : ''}{active.license ? ` · ${active.license}` : ''}{active.sourceUrl && /^https:\/\//i.test(active.sourceUrl) && <> · <a className="underline" href={active.sourceUrl} target="_blank" rel="noopener noreferrer">{isAr ? 'مصدر الصورة' : 'Photo source'}</a></>}</p>}
        {!active && !studioFallback && sourceNote && <p>{sourceNote}</p>}
        {active && galleryLink && <p><a href={galleryLink} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4">{isAr ? 'معرض الشركة المصنعة' : 'Manufacturer product gallery'} <ArrowUpRight size={14}/></a></p>}
        {(sourceName || verifiedDate) && <p>{isAr ? 'مصدر المواصفات:' : 'Specification source:'} {sourceName} {verifiedDate}</p>}
      </div>
      <dialog ref={dialogRef} aria-label={title} onCancel={() => setLightboxOpen(false)} onClose={() => {setLightboxOpen(false); openerRef.current?.focus();}}
        onKeyDown={e => { if (e.key === 'ArrowRight') select(index + (isAr ? -1 : 1)); if (e.key === 'ArrowLeft') select(index + (isAr ? 1 : -1)); }}
        className="m-auto max-h-[96dvh] w-[min(94vw,1100px)] max-w-none rounded-lg bg-black p-4 text-white backdrop:bg-black/80">
        <div className="flex items-center justify-between gap-3"><p className="text-sm">{title}</p><button autoFocus type="button" onClick={() => setLightboxOpen(false)} aria-label={isAr ? 'إغلاق' : 'Close'} className="grid size-11 place-items-center"><X size={24}/></button></div>
        {lightboxOpen && active && (failed === url
          ? <p role="status" className="py-8 text-center">{isAr ? 'تعذر تحميل الصورة. اختر زاوية أخرى أو افتح المصدر.' : 'Unable to load this photo. Choose another angle or open the source.'}</p>
          : <img src={url} alt={caption || title} onError={() => setFailed(url)} className="mx-auto max-h-[74dvh] max-w-full object-contain"/>)}
        {photos.length > 1 && <div className="flex justify-center gap-4"><button type="button" onClick={() => select(index-1)} aria-label={isAr ? 'السابق' : 'Previous'} className="grid size-11 place-items-center"><ChevronLeft/></button><button type="button" onClick={() => select(index+1)} aria-label={isAr ? 'التالي' : 'Next'} className="grid size-11 place-items-center"><ChevronRight/></button></div>}
      </dialog>
    </section>
  );
}
