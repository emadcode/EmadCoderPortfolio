import { OrbitControls, Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Box, FileUp, Layers, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { OFFICIAL_CAD_ASSETS, MAX_CAD_BYTES, validateStepInput, cadBounds, autoCadRotation, cadFitDistance, type CadMesh, type CadImportResult } from '../../lib/cadImportTypes.js';
import { SceneContainer } from './SceneContainer.js';
import kernelLicense from 'occt-import-js/dist/license.occt-import-js.txt?url';
import occtLicense from 'occt-import-js/dist/license.occt.txt?url';

type Imported = { name: string; source: 'manufacturer' | 'local'; meshes: CadMesh[]; triangleCount: number; assetId?: string };
const photoBase = 'images/hardware/laptops/';
const errors: Record<string, [string, string]> = {
  size: ['Choose a STEP file no larger than 30 MB.', 'اختر ملف STEP لا يزيد على 30 ميجابايت.'],
  format: ['Only standard STEP/STP files are supported.', 'ندعم ملفات STEP/STP الهندسية فقط.'],
  complexity: ['The model is too complex for this browser. Export a lighter STEP assembly.', 'المجسم معقد جدًا لهذا المتصفح. صدّر تجميع STEP أخف.'],
  kernel: ['CAD engine could not start.', 'تعذر تشغيل محرك CAD.'],
  parse: ['The STEP file could not be read. Try a valid STEP export.', 'تعذرت قراءة ملف STEP. جرّب ملفًا صالحًا.'],
  network: ['The official source could not be downloaded. Download the STEP file from its source and open it locally.', 'تعذر تنزيل الملف الرسمي. نزّله من مصدره ثم افتحه محليًا.'],
  timeout: ['The import took too long. Try a smaller file or device with more memory.', 'استغرق الاستيراد وقتًا طويلًا. جرّب ملفًا أصغر أو جهازًا بذاكرة أكبر.'],
};

function CadAssembly({ meshes, exploded, selected, isolated, onSelect, rotation }: {
  meshes: CadMesh[]; exploded: number; selected: number | null; isolated: boolean; onSelect: (i: number) => void; rotation: [number, number, number];
}) {
  const prepared = useMemo(() => {
    const box = new THREE.Box3();
    const parts = meshes.map((m) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
      if (m.normals?.length === m.positions.length) geometry.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
      geometry.setIndex(new THREE.BufferAttribute(m.indices, 1));
      if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      const bounds = geometry.boundingBox!;
      box.union(bounds);
      return { geometry, center: bounds.getCenter(new THREE.Vector3()) };
    });
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const scale = 3.1 / Math.max(1e-6, size.x, size.y, size.z);
    return { parts, center, scale, offset: center.clone().multiplyScalar(-scale) };
  }, [meshes]);
  useEffect(() => () => prepared.parts.forEach(p => p.geometry.dispose()), [prepared]);
  return (
    <group rotation={rotation}>
      <group scale={prepared.scale} position={prepared.offset}>
        {prepared.parts.map((p, i) => {
          const offset = p.center.clone().sub(prepared.center).multiplyScalar(exploded * 0.65);
          const color = meshes[i].color;
          return <mesh key={i} geometry={p.geometry} position={offset} visible={!isolated || selected === i}
            onClick={e => { e.stopPropagation(); onSelect(i); }}>
            <meshStandardMaterial color={i === selected ? '#4191ff' : color ? new THREE.Color(...color) : '#aeb8c4'}
              metalness={0.24} roughness={0.52} side={THREE.DoubleSide}/>
          </mesh>;
        })}
      </group>
    </group>
  );
}

/** Reframe the full assembly as geometry separates or viewport dimensions change. */
function CadFitCamera({ bounds, exploded }: { bounds: [number,number,number] | null; exploded: number }) {
  const { camera, size, controls, invalidate } = useThree();
  useEffect(()=>{
    if (!(camera instanceof THREE.PerspectiveCamera) || size.width <= 0 || size.height <= 0) return;
    const orbit = controls as unknown as {target?: THREE.Vector3; update?: ()=>void} | null;
    const direction = camera.position.clone().sub(orbit?.target ?? new THREE.Vector3()).normalize();
    if (!direction.lengthSq()) direction.set(1,1,1).normalize();
    const distance = cadFitDistance(bounds, size.width/size.height, exploded, camera.fov);
    orbit?.target?.set(0,0,0);
    camera.position.copy(direction.multiplyScalar(distance));
    camera.lookAt(0,0,0); orbit?.update?.(); invalidate();
  },[bounds, exploded, camera, size.width, size.height, controls, invalidate]);
  return null;
}

/** Explicitly loaded manufacturer CAD or a local, private user file. Never claims CAD for another SKU. */
export default function CadWorkbench({ isAr }: { isAr: boolean }) {
  const [assetId, setAssetId] = useState(OFFICIAL_CAD_ASSETS[0].id);
  const asset = OFFICIAL_CAD_ASSETS.find(a => a.id === assetId) ?? OFFICIAL_CAD_ASSETS[0];
  const [orientation, setOrientation] = useState<'auto'|'native'|'zup'|'xup'|'flip'>('auto');
  const [detail, setDetail] = useState<'standard'|'lightweight'>('standard');
  const [model, setModel] = useState<Imported | null>(null);
  const bounds = useMemo(() => model ? cadBounds(model.meshes) : null, [model]);
  const rotation: [number,number,number] = orientation === 'auto' ? autoCadRotation(bounds) : orientation === 'zup' ? [-Math.PI/2,0,0] : orientation === 'xup' ? [0,0,Math.PI/2] : orientation === 'flip' ? [Math.PI,0,0] : [0,0,0];
  const [status, setStatus] = useState<'idle' | 'downloading' | 'importing'>('idle');
  const [error, setError] = useState('');
  const [exploded, setExploded] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [isolated, setIsolated] = useState(false);
  const [reset, setReset] = useState(0);
  const worker = useRef<Worker | null>(null);
  const controller = useRef<AbortController | null>(null);
  const timer = useRef<number | null>(null);
  const job = useRef(0);
  const stop = () => {
    ++job.current; worker.current?.terminate(); worker.current = null;
    controller.current?.abort(); controller.current = null;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => () => stop(), []);
  const resetView = () => { setExploded(0); setSelected(null); setIsolated(false); setOrientation('auto'); setReset(v => v + 1); };
  const fail = (key: string) => { stop(); setStatus('idle'); setError(key); };
  const startImport = (bytes: ArrayBuffer, name: string, source: Imported['source'], id: number, sourceAssetId?: string) => {
    if (job.current !== id) return;
    if (!bytes.byteLength || bytes.byteLength > MAX_CAD_BYTES) return fail('size');
    setStatus('importing'); setError('');
    const w = new Worker(new URL('../../lib/cadImport.worker.ts', import.meta.url));
    worker.current = w;
    timer.current = window.setTimeout(() => fail('timeout'), 120_000);
    w.onmessage = ({ data }: MessageEvent<CadImportResult>) => {
      if (job.current !== id) return;
      if (!data.ok) return fail(data.error);
      stop(); setModel({ name, source, meshes: data.meshes, triangleCount: data.triangleCount, assetId: sourceAssetId });
      setStatus('idle'); resetView();
    };
    w.onerror = () => { if (job.current === id) fail('kernel'); };
    w.postMessage({ bytes, lightweight: detail === 'lightweight' || window.innerWidth < 768 }, [bytes]);
  };
  const loadOfficial = async () => {
    stop(); const id = job.current; setModel(null); setStatus('downloading'); setError('');
    const c = new AbortController(); controller.current = c;
    timer.current = window.setTimeout(() => fail('timeout'), 60_000);
    try {
      const res = await fetch(asset.url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error('network');
      const len = Number(res.headers.get('content-length'));
      if (len > MAX_CAD_BYTES) throw new Error('size');
      const bytes = await res.arrayBuffer();
      if (job.current !== id) return;
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
      if (bytes.byteLength !== asset.sizeBytes) return fail('network');
      startImport(bytes, asset.name, 'manufacturer', id, asset.id);
    } catch (err) { if (job.current === id) fail(err instanceof Error && err.message === 'size' ? 'size' : 'network'); }
  };
  const loadLocal = async (file?: File) => {
    if (!file) return;
    stop(); setModel(null); setError('');
    const reason = validateStepInput(file.name, file.size);
    if (reason) return fail(reason);
    const id = job.current;
    setStatus('importing');
    try { startImport(await file.arrayBuffer(), file.name, 'local', id); }
    catch { if (job.current === id) fail('parse'); }
  };
  const base = import.meta.env.BASE_URL;
  const busy = status !== 'idle';
  const btn = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-50';
  const fallback = <div className="grid h-full place-items-center p-5 text-center text-sm">{isAr ? 'WebGL غير متاح. استخدم المصدر للمراجعة.' : 'WebGL unavailable. Open the source to inspect the CAD.'}</div>;
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)]">
      <div className="grid min-w-0 gap-6 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:p-7">
        <div className="min-w-0 space-y-4">
          <div className="flex items-center gap-2 text-xs text-[var(--accent-text)]"><Box size={16}/>{isAr ? 'معمل CAD — الملفات الأصلية' : 'CAD Lab — original engineering files'}</div>
          <h2 className="font-display text-2xl font-bold">{isAr ? 'هندسة الجهاز الحقيقية' : 'Real hardware geometry'}</h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{isAr ? 'افحص ملف STEP الأصلي من Framework أو افتح ملفًا هندسيًا مرخصًا لجهازك. المعالجة محلية داخل المتصفح؛ لا يتم رفع ملفاتك.' : 'Inspect Framework’s original STEP assembly or open a licensed engineering file for your own device. Files are processed locally in your browser, not uploaded.'}</p>
          <div className="space-y-2">
            <label className="block text-sm font-semibold" htmlFor="cad-source">{isAr ? 'ملفات الشركة الأصلية' : 'Manufacturer CAD library'}</label>
            <select id="cad-source" value={asset.id} disabled={busy} onChange={e=>{setAssetId(e.target.value);setModel(null);setError('');resetView();}} className="min-h-11 w-full min-w-0 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 text-sm">{OFFICIAL_CAD_ASSETS.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
            <p className="text-xs text-[var(--text-secondary)]">{isAr ? asset.scopeAr : asset.scopeEn} · {(asset.sizeBytes/1024/1024).toFixed(1)} MB</p>
            <label className="flex flex-wrap items-center gap-2 text-xs">{isAr ? 'جودة العرض' : 'CAD detail'}<select disabled={busy} value={detail} onChange={e=>setDetail(e.target.value as typeof detail)} className="min-h-11 rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2"><option value="standard">{isAr?'قياسية (تلقائية للموبايل)':'Standard (adaptive on mobile)'}</option><option value="lightweight">{isAr?'خفيفة':'Lightweight'}</option></select></label>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={loadOfficial} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--accent)] px-4 text-sm font-semibold text-white disabled:opacity-50"><Box size={16}/>{isAr ? 'تحميل CAD الرسمي وعرضه' : 'Load official CAD'}</button>
              <a href={asset.source} target="_blank" rel="noopener noreferrer" className={btn}>{isAr ? 'مصدر الشركة' : 'Manufacturer source'}<ArrowUpRight size={14}/></a>
              <label className={btn + ' cursor-pointer focus-within:outline focus-within:outline-2'}><FileUp size={16}/>{isAr ? 'فتح STEP من جهازك' : 'Open local STEP'}<input type="file" accept=".step,.stp" disabled={busy} className="sr-only" aria-label={isAr ? 'فتح ملف STEP محلي' : 'Open local STEP file'} onChange={e => { void loadLocal(e.target.files?.[0]); e.target.value = ''; }}/></label>
            </div>
          </div>
          <p className="text-xs text-[var(--text-secondary)]"><a href={asset.productUrl} className="underline" target="_blank" rel="noopener noreferrer">{isAr ? 'صفحة المنتج الرسمية' : 'Official product page'}</a> · © Framework Computer Inc. · <a href={asset.licenseUrl} className="underline" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p>
        </div>
        <div className="grid min-w-0 grid-cols-2 gap-3">
          {(asset.id==='framework-12' ? [
            { src: 'framework-12-tablet.jpg', alt: isAr ? 'Framework Laptop 12 في وضع التابلت' : 'Framework Laptop 12 in tablet mode', author:'Junaruga', license:'CC0 1.0', licenceUrl:'https://creativecommons.org/publicdomain/zero/1.0/', source:'https://commons.wikimedia.org/wiki/File:Framework_Laptop_12_running_Sway,_Firefox,_wvkbd,_and_htop.jpg' },
          ] : asset.id==='framework-13' ? [
            { src: 'framework-13-amd-exterior.png', alt: isAr ? 'Framework Laptop 13 AMD، الهيكل الحقيقي' : 'Framework Laptop 13 AMD exterior', author: 'Thcipriani', license: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Framework_laptop_AMD_13.jpg' },
            { src: 'framework-13-amd-internals.jpg', alt: isAr ? 'Framework Laptop 13 AMD 2023، الأجزاء الداخلية الفعلية' : 'Framework Laptop 13 AMD 2023 internals', author: 'Ogidya', license: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Framework_Laptop_13_-_2023_AMD_Ryzen_-_Internal_motherboard_and_component_view.jpg' },
          ] : []).map(p => <figure key={p.src} className="min-w-0 overflow-hidden rounded-lg border border-[var(--hairline)]">
            <img src={base + photoBase + p.src} alt={p.alt} loading="lazy" decoding="async" className="aspect-[4/3] w-full bg-[var(--studio-bg)] object-contain"/>
            <figcaption className="p-2 text-[10px] leading-relaxed text-[var(--text-secondary)]"><span className="block font-medium text-[var(--text-primary)]">{p.alt}</span><a href={p.source} target="_blank" rel="noopener noreferrer" className="underline">{p.author} / Wikimedia Commons</a> · <a href={p.licenceUrl} target="_blank" rel="noopener noreferrer" className="underline">{p.license}</a> · {isAr ? 'معاينة مصغرة' : 'Resized preview'}</figcaption>
          </figure>)}
          {asset.id.startsWith('framework-16') && <div className="col-span-2 flex min-h-40 flex-col justify-center gap-3 rounded-lg border border-[var(--hairline)] p-4"><p className="font-semibold">{isAr?'صور Framework Laptop 16':'Framework Laptop 16 product photographs'}</p><p className="text-xs text-[var(--text-secondary)]">{isAr?'اعرض الصور الأصلية لدى الشركة؛ لم يتم التحقق من ترخيص إعادة نشرها.':'View the manufacturer’s original gallery; redistribution rights not verified.'}</p><a href={asset.productUrl} target="_blank" rel="noopener noreferrer" className={btn}>{isAr?'المعرض الرسمي':'Official gallery'}<ArrowUpRight size={14}/></a></div>}
        </div>
      </div>
      {busy && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] p-4" role="status"><span className="text-sm">{status === 'downloading' ? (isAr ? 'جاري تنزيل ملف الشركة…' : "Downloading manufacturer's file…") : (isAr ? 'جاري تحويل هندسة STEP للعرض…' : 'Converting STEP geometry for viewing…')}</span><button type="button" onClick={() => { stop(); setStatus('idle'); }} className={btn}>{isAr ? 'إلغاء' : 'Cancel'}</button></div>}
      {error && <p role="alert" className="border-t border-[var(--hairline)] p-4 text-sm text-[var(--status-warning)]">{(errors[error] ?? errors.parse)[isAr ? 1 : 0]}</p>}
      {model && <div className="border-t border-[var(--hairline)]">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div><p className="font-semibold">{model.name}</p><p className="text-xs text-[var(--text-secondary)]">{model.source === 'manufacturer' ? (isAr ? 'هندسة المصدر الرسمي' : 'Manufacturer CAD geometry') : (isAr ? 'ملف المستخدم — المطابقة غير متحققة' : 'User file — product identity unverified')} · {model.meshes.length} {isAr ? 'أجزاء شبكية' : 'mesh parts'} · {model.triangleCount.toLocaleString()} △</p></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setExploded(v => v ? 0 : 1)} aria-pressed={exploded > 0} className={btn}><Layers size={16}/>{exploded ? (isAr ? 'إعادة التجميع' : 'Reassemble') : (isAr ? 'فصل الأجزاء' : 'Explode parts')}</button>
            <button type="button" onClick={resetView} className={btn}><RotateCcw size={16}/>{isAr ? 'إعادة ضبط' : 'Reset view'}</button>
            <button type="button" onClick={() => { setModel(null); resetView(); }} className={btn}>{isAr ? 'إغلاق الملف' : 'Close file'}</button>
          </div>
        </div>
        <SceneContainer key={reset} allowWeakDevice renderOnDemand className="h-[clamp(260px,80vw,400px)] sm:h-[500px] min-w-0 w-full" cameraPosition={[3.1, 3.1, 3.9]} transparent fallback={fallback} ariaLabel={model.name}>
          <color attach="background" args={['#202630']}/><ambientLight intensity={0.6}/><directionalLight position={[3, 6, 5]} intensity={2.3}/>
          <Environment resolution={64} frames={1}><Lightformer intensity={2} position={[0, 3, 2]} scale={[4, 4, 1]}/><Lightformer intensity={1} position={[-3, 1, -3]} scale={[3, 3, 1]}/></Environment>
          <OrbitControls makeDefault minDistance={1.8} maxDistance={35} enablePan/>
          <CadFitCamera bounds={bounds} exploded={exploded}/>
          <CadAssembly meshes={model.meshes} exploded={exploded} selected={selected} isolated={isolated} onSelect={setSelected} rotation={rotation}/>
        </SceneContainer>
        <div className="grid min-w-0 gap-3 p-4 sm:grid-cols-2">
          {bounds && <p className="text-xs text-[var(--text-secondary)] sm:col-span-2">{isAr?'أبعاد صندوق حدود الملف X × Y × Z (مم)':'CAD bounding box X × Y × Z (mm)'}: <span dir="ltr" className="font-semibold">{bounds.map(v=>v.toFixed(2)).join(' × ')}</span></p>}
          <label className="flex min-w-0 flex-col gap-1 text-xs">{isAr?'اتجاه النموذج':'Model orientation'}<select className="min-h-11 min-w-0 w-full rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2" value={orientation} onChange={e=>setOrientation(e.target.value as typeof orientation)}><option value="auto">{isAr?'تلقائي':'Auto'}</option><option value="native">{isAr?'المحاور الأصلية':'Native axes'}</option><option value="zup">Z-up</option><option value="xup">X-up</option><option value="flip">{isAr?'قلب 180°':'Flip 180°'}</option></select></label>
          <label className="flex min-w-0 flex-col gap-1 text-xs">{isAr?'مسافة الفصل':'Explosion distance'} — {Math.round(exploded*100)}%<input className="min-h-11 w-full" type="range" min="0" max="1" step="0.05" value={exploded} onChange={e=>setExploded(Number(e.target.value))}/></label>
          <label className="flex min-w-0 flex-col gap-1 text-xs">{isAr ? 'أجزاء الملف' : 'CAD parts'}<select value={selected ?? ''} className="min-h-11 min-w-0 w-full rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] p-2" onChange={e => { setSelected(e.target.value === '' ? null : Number(e.target.value)); setIsolated(false); }}><option value="">{isAr ? 'كل الأجزاء' : 'All parts'}</option>{model.meshes.map((m,i) => <option key={i} value={i}>{m.name || (isAr ? 'جزء' : 'Part')} {i+1}</option>)}</select></label>
          <button type="button" disabled={selected === null} aria-pressed={isolated} className={btn} onClick={() => setIsolated(v => !v)}>{isolated ? (isAr ? 'إظهار الجميع' : 'Show all') : (isAr ? 'عزل الجزء' : 'Isolate part')}</button>
          <p className="sm:col-span-2 text-xs text-[var(--text-secondary)]">{isAr ? 'الفصل حركة بصرية لمجموعات الملف، لا يمثل ترتيب صيانة معتمدًا.' : 'Explosion offsets the CAD mesh groups, not a manufacturer-approved disassembly sequence.'}</p>
        </div>
      </div>}
      <div className="border-t border-[var(--hairline)] px-5 py-3 text-[10px] text-[var(--text-secondary)]">CAD engine: <a className="underline" href="https://github.com/kovacsv/occt-import-js/tree/0.0.23" target="_blank" rel="noopener noreferrer">occt-import-js 0.0.23</a> · <a className="underline" href={kernelLicense}>LGPL notice</a> · <a className="underline" href={occtLicense}>Open CASCADE notice</a> · <a className="underline" href="https://github.com/Open-Cascade-SAS/OCCT" target="_blank" rel="noopener noreferrer">OCCT source</a></div>
    </div>
  );
}
