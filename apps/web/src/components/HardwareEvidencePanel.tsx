import { ExternalLink, Box, Wrench, Image as ImageIcon } from 'lucide-react';
import { HARDWARE_EVIDENCE } from '../lib/hardwareEvidence.js';
import { officialGalleryUrl } from '../lib/productGallery.js';

export function HardwareEvidencePanel({ id, manufacturerUrl, isAr }: {id:string; manufacturerUrl:string; isAr:boolean}) {
  const sources = HARDWARE_EVIDENCE[id] ?? [];
  const labels = { 'oem-3d': isAr?'3D رسمي تفاعلي':'Official interactive 3D', 'oem-repair': isAr?'دليل الشركة / الصيانة':'Manufacturer repair guide', 'review': isAr?'مراجعة بصور فعلية':'Photographic review', 'teardown': isAr?'صور أو فيديو فك حقيقي':'Actual teardown media' };
  return <section aria-label={isAr?'مراجع الجهاز الحقيقية':'Real device references'} className="border-t border-[var(--hairline)] bg-[var(--bg-surface)] p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{isAr?'مراجع الجهاز الحقيقية':'Real device references'}</h3>
      <a href={officialGalleryUrl(manufacturerUrl)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-[var(--accent-text)]"><ImageIcon size={15}/>{isAr?'صور الشركة':'Manufacturer photos'}<ExternalLink size={13}/></a>
    </div>
    <div className="grid min-w-0 gap-2 sm:grid-cols-2">{sources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="flex min-h-16 min-w-0 items-center gap-3 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] p-3 text-[var(--text-primary)] hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2">
      {source.kind==='oem-3d'?<Box size={21} className="shrink-0 text-[var(--accent-text)]"/>:<Wrench size={19} className="shrink-0 text-[var(--accent-text)]"/>}
      <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{labels[source.kind]} · {source.provider}</span><span className="mt-1 block break-words text-[11px] text-[var(--text-secondary)]">{source.match}</span></span><ExternalLink size={15} className="shrink-0"/>
    </a>)}</div>
    <p className="mt-3 text-xs text-[var(--text-secondary)]">{isAr?'تُفتح المراجع من مصادرها الأصلية؛ قد تختلف التهيئة عن SKU المحدد. العرض المحلي تعليمي وليس ملف CAD رسميًا لهذا الجهاز.':'References open at their original sources; configurations may differ from this SKU. The local viewer is educational, not the exact manufacturer CAD for this model.'}</p>
  </section>;
}
