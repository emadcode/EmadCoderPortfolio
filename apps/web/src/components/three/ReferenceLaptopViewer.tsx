import { OrbitControls } from '@react-three/drei';
import { useState } from 'react';
import { SceneContainer } from './SceneContainer.js';

interface Props {
  name: string;
  dimensions: string;
  display: number;
  cooling: string;
  isAr: boolean;
  shellOnly?: boolean;
}

/** Dimensional teaching model, not a reproduction of a manufacturer CAD or teardown. */
export default function ReferenceLaptopViewer({ name, dimensions, display, cooling, isAr, shellOnly = false }: Props) {
  const [open, setOpen] = useState(true);
  const [spread, setSpread] = useState(0);
  const [reset, setReset] = useState(0);
  const [w, d, h] = dimensions.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const width = 2.8;
  const depth = w && d ? width * d / w : 1.9;
  const thickness = w && h ? width * h / w : 0.15;
  const lidHeight = Math.min(depth * 0.9, width * 0.68);
  const button = 'min-h-11 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 text-xs font-medium text-[var(--text-primary)]';
  const fallback = <div className="flex h-full items-center justify-center p-6 text-center text-sm text-[var(--text-secondary)]">{isAr ? 'تعذر عرض WebGL. راجع الأبعاد والمواصفات أدناه.' : 'WebGL is unavailable. See dimensions and specifications below.'}</div>;
  return (
    <div className="bg-[var(--bg-surface)]">
      <div className="flex flex-wrap items-center gap-2 p-3">
        <button type="button" className={button} aria-pressed={open} onClick={() => setOpen(!open)}>{open ? (isAr ? 'إغلاق الشاشة' : 'Close lid') : (isAr ? 'فتح الشاشة' : 'Open lid')}</button>
        {shellOnly && <button type="button" className={button} aria-pressed={spread > 0} onClick={() => setSpread(spread ? 0 : 0.65)}>{spread ? (isAr ? 'إعادة تجميع الهيكل' : 'Reassemble shell') : (isAr ? 'فصل طبقات الهيكل' : 'Separate shell layers')}</button>}
        <button type="button" className={button} onClick={() => { setOpen(true); setSpread(0); setReset(v => v + 1); }}>{isAr ? 'إعادة ضبط' : 'Reset view'}</button>
      </div>
      <SceneContainer key={reset} allowWeakDevice renderOnDemand className="h-[340px] w-full sm:h-[450px]" cameraPosition={[3.6, 2.8, 4.1]} fallback={fallback} ariaLabel={name}>
        <ambientLight intensity={1.25} />
        <directionalLight position={[3, 6, 5]} intensity={2.1} />
        <directionalLight position={[-4, 2, -3]} intensity={1} />
        <OrbitControls enablePan={false} minDistance={2.4} maxDistance={9} />
        <group position={[0, -0.4, 0]}>
          <mesh position={[0, -spread, 0]}>
            <boxGeometry args={[width, thickness * 0.45, depth]} />
            <meshStandardMaterial color="#59616b" metalness={0.5} roughness={0.45} />
          </mesh>
          <mesh position={[0, thickness * 0.48 + spread, 0]}>
            <boxGeometry args={[width * 0.995, thickness * 0.5, depth * 0.99]} />
            <meshStandardMaterial color="#a5adb7" metalness={0.45} roughness={0.43} />
          </mesh>
          <group position={[0, thickness * 0.78 + spread, -depth / 2 + 0.025]} rotation={[open ? -0.22 : Math.PI / 2, 0, 0]}>
            <mesh position={[0, lidHeight / 2, 0]}>
              <boxGeometry args={[width, lidHeight, thickness * 0.26]} />
              <meshStandardMaterial color="#626c78" metalness={0.42} roughness={0.4} />
            </mesh>
            <mesh position={[0, lidHeight / 2, thickness * 0.14]}>
              <planeGeometry args={[width * 0.93, lidHeight * 0.89]} />
              <meshStandardMaterial color="#182e45" roughness={0.32} />
            </mesh>
          </group>
          <mesh position={[0, thickness * 0.75 + spread, -depth * 0.12]}>
            <boxGeometry args={[width * 0.83, 0.012, depth * 0.39]} />
            <meshStandardMaterial color="#292e34" roughness={0.65} />
          </mesh>
          <mesh position={[0, thickness * 0.75 + spread, depth * 0.29]}>
            <boxGeometry args={[width * 0.32, 0.009, depth * 0.23]} />
            <meshStandardMaterial color="#858d96" roughness={0.55} />
          </mesh>
        </group>
      </SceneContainer>
      <div className="space-y-1 p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
        <p className="font-semibold text-[var(--text-primary)]">{isAr ? 'نموذج تعليمي تقريبي للهيكل، وليس CAD مطابقًا أو دليل تفكيك.' : 'Approximate dimensional teaching model, not exact CAD or a teardown guide.'}</p>
        <p dir="ltr">{dimensions} · {display}″</p>
        <p>{isAr ? 'التبريد حسب المواصفات المنشورة:' : 'Cooling from published specifications:'} {cooling}</p>
        <p>{isAr ? 'مواضع القطع الداخلية ومسارات الهواء غير موثقة، لذلك لا نعرضها كتفاصيل حقيقية.' : 'Internal placements and airflow paths are not verified and are intentionally not depicted as real.'}</p>
      </div>
    </div>
  );
}
