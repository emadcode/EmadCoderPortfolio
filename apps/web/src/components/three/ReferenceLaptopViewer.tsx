import type { LaptopVerifiedPort } from '@emadcoder/shared';
import { Environment, Lightformer, OrbitControls, RoundedBox, useTexture } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { getLaptopVisualProfile } from '../../lib/laptopVisuals.js';
import { SceneContainer } from './SceneContainer.js';

interface Props {
  name: string;
  laptopId?: string;
  sourceUrl?: string;
  dimensions: string;
  display: number;
  displaySpec?: string;
  cooling: string;
  isAr: boolean;
  shellOnly?: boolean;
  ports?: LaptopVerifiedPort[];
  fallbackImage?: string;
}

interface Style { finish: string; dark: boolean; pad: number; radius: number; trackpoint?: boolean; notch?: boolean; numpad?: boolean }
function styleFor(name: string): Style {
  if (/macbook/i.test(name)) return { finish: '#aeb3bb', dark: false, pad: 0.43, radius: 0.035, notch: true };
  if (/thinkpad/i.test(name)) return { finish: '#25272a', dark: true, pad: 0.34, radius: 0.025, trackpoint: true };
  if (/razer/i.test(name)) return { finish: '#171a1b', dark: true, pad: 0.39, radius: 0.025 };
  if (/zenbook/i.test(name)) return { finish: '#333d50', dark: true, pad: 0.39, radius: 0.034 };
  if (/galaxy/i.test(name)) return { finish: '#7c8188', dark: true, pad: 0.40, radius: 0.026 };
  if (/surface/i.test(name)) return { finish: '#b5bbc1', dark: false, pad: 0.38, radius: 0.035 };
  if (/latitude/i.test(name)) return { finish: '#858a90', dark: true, pad: 0.35, radius: 0.028 };
  if (/precision|hp 250/i.test(name)) return { finish: '#888e94', dark: true, pad: 0.32, radius: 0.026, numpad: true };
  if (/loq/i.test(name)) return { finish: '#58616b', dark: true, pad: 0.31, radius: 0.022, numpad: true };
  if (/cyborg|tuf|nitro|gigabyte/i.test(name)) return { finish: '#303943', dark: true, pad: 0.30, radius: 0.024, numpad: true };
  return { finish: '#35393e', dark: true, pad: 0.29, radius: 0.026, numpad: true };
}

const keyRows: string[][] = [
  ['esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','⌫'],
  ['~','1','2','3','4','5','6','7','8','9','0','-','=','del'],
  ['tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
  ['caps','A','S','D','F','G','H','J','K','L',';','\'','enter'],
  ['shift','Z','X','C','V','B','N','M',',','.','/','shift'],
  ['ctrl','fn','alt','space','alt','←','↑','↓','→'],
];
function Keyboard({ width, depth, y, z, numpad, lighting }: { width: number; depth: number; y: number; z: number; numpad?: boolean; lighting?: string }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const keys = useMemo(() => {
    const mainWidth = numpad ? width * 0.75 : width;
    const rows = keyRows.map((row, r) => {
      const weights = row.map(k => ({ shift: 1.6, caps: 1.5, enter: 1.6, tab: 1.4, space: 5.25 }[k] ?? 1));
      const total = weights.reduce((a,b) => a+b,0);
      let x = -width / 2;
      return row.map((key,c) => {
        const w = mainWidth * weights[c] / total;
        const item = { key, x: x + w/2, z: -depth/2 + (r+0.5)*depth/keyRows.length, w: w*0.88, d: depth/keyRows.length*0.82 };
        x += w;
        return item;
      });
    }).flat();
    if(numpad) for(let r=0;r<6;r++) for(let c=0;c<3;c++) {
      const w = width*0.23/3;
      rows.push({key: [['num','/','*'],['7','8','9'],['4','5','6'],['1','2','3'],['0','.','+'],['-','del','↵']][r][c],x: width/2-width*0.23+(c+0.5)*w,z:-depth/2+(r+0.5)*depth/6,w:w*0.88,d:depth/6*0.82});
    }
    return rows;
  }, [width, depth, numpad]);
  const texture = useMemo(() => {
    const c=document.createElement('canvas'); c.width=1024; c.height=512;
    const ctx=c.getContext('2d')!;
    ctx.fillStyle='#15171b';ctx.fillRect(0,0,c.width,c.height);
    for(const k of keys) {
      const x=(k.x/width+0.5)*c.width; const y0=(k.z/depth+0.5)*c.height;
      const w=k.w/width*c.width; const h=k.d/depth*c.height;
      ctx.fillStyle='#252930'; ctx.fillRect(x-w/2,y0-h/2,w,h);
      ctx.strokeStyle=lighting || '#3d4149';ctx.strokeRect(x-w/2+1,y0-h/2+1,w-2,h-2);
      ctx.fillStyle='#d8dbe1';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font=`${k.key.length>3?13:20}px system-ui`; if(k.key!=='space')ctx.fillText(k.key,x,y0);
    }
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=2; return t;
  }, [keys, width, depth, lighting]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  useEffect(()=>{
    if(!mesh.current) return;
    const dummy = new THREE.Object3D();
    keys.forEach((k,i)=>{dummy.position.set(k.x,0,k.z);dummy.scale.set(k.w,0.012,k.d);dummy.updateMatrix();mesh.current!.setMatrixAt(i,dummy.matrix)});
    mesh.current.instanceMatrix.needsUpdate=true;
  },[keys]);
  return <group position={[0,y,z]}>
    <instancedMesh ref={mesh} args={[undefined, undefined, keys.length]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#26292e" roughness={0.68}/></instancedMesh>
    <mesh position={[0,0.008,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[width,depth]}/><meshStandardMaterial map={texture} roughness={0.65} polygonOffset polygonOffsetFactor={-1}/></mesh>
  </group>;
}

function Screen({ width, height, laptopId, mode }: { width: number; height: number; laptopId?: string; mode: 'wallpaper' | 'black' | 'test' }) {
  const wallpaper=useTexture(`${import.meta.env.BASE_URL}images/hardware/wallpapers/${laptopId ?? 'lap-thinkpad-e14-g5'}.webp`);
  wallpaper.colorSpace=THREE.SRGBColorSpace;
  const test=useMemo(()=>{
    const c=document.createElement('canvas');c.width=720;c.height=480;
    const ctx=c.getContext('2d')!;const colors=['#ffffff','#ffff00','#00ffff','#00ff00','#ff00ff','#ff0000','#0000ff','#000000'];
    colors.forEach((color,i)=>{ctx.fillStyle=color;ctx.fillRect(i*90,0,90,380);});
    for(let i=0;i<16;i++){const v=Math.round(i/15*255);ctx.fillStyle=`rgb(${v},${v},${v})`;ctx.fillRect(i*45,380,45,100);}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
  },[]);
  useEffect(()=>()=>test.dispose(),[test]);
  return <mesh><planeGeometry args={[width,height]}/><meshBasicMaterial color={mode==='black'?'#080a0f':'#ffffff'} map={mode==='wallpaper'?wallpaper:mode==='test'?test:null}/></mesh>;
}

/** Product-shaped reconstruction using published dimensions. Not manufacturer CAD or an exact teardown. */
export default function ReferenceLaptopViewer({ name, laptopId, sourceUrl, dimensions, display, displaySpec, cooling, isAr, shellOnly = false, ports = [], fallbackImage }: Props) {
  const [backdrop,setBackdrop]=useState<'studio'|'dark'|'light'>('studio');
  const [screenMode,setScreenMode]=useState<'wallpaper'|'black'|'test'>('wallpaper');
  const [open, setOpen] = useState(true);
  const [spread, setSpread] = useState(0);
  const [reset, setReset] = useState(0);
  const cameraViews: { label: [string, string]; position: [number, number, number] }[] = [
    { label: ['Overview', 'نظرة عامة'], position: [3.6, 2.8, 4.1] },
    { label: ['Keyboard', 'الكيبورد'], position: [0, 4, 2.7] },
    { label: ['Left side', 'اليسار'], position: [-4.5, .6, .2] },
    { label: ['Right side', 'اليمين'], position: [4.5, .6, .2] },
    { label: ['Rear', 'الخلف'], position: [1.5, 1.8, -4.5] },
    { label: ['Bottom', 'الأسفل'], position: [0, -4, 1.45] },
  ];
  const [cameraView, setCameraView] = useState(0);
  const [community, setCommunity] = useState(false);
  const original=styleFor(name);
  const profile=getLaptopVisualProfile(laptopId ?? '');
  const p=profile?{...original, finish:profile.finish, pad:profile.pad,radius:profile.radius,numpad:profile.keyboard==='numeric',trackpoint:profile.trackpoint,notch:profile.camera==='notch'}:original;
  const metalness=profile?.metal?0.63:0.16;
  const portLayout: LaptopVerifiedPort[]=ports.length?ports:(profile?.portLayout ?? []).map(port=>({...port,side:port.side as LaptopVerifiedPort['side']}));
  const hingeOffset=profile?.rear ?? .045;
  const chin=profile?.chin ?? .10;
  const bezel=profile?.bezel ?? .05;
  const lighting=({white:'#8e9bba',blue:'#2681d7',amber:'#bd8b35',violet:'#914fd4',green:'#2fbd72'} as Record<string,string>)[profile?.backlight ?? ''];

  const [w, d, h] = dimensions.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const width = 2.8;
  const depth = w && d ? width * d / w : 1.9;
  const thickness = w && h ? width * h / w : 0.15;
  const resolution=displaySpec?.match(/(\d{3,4})\s*[×x]\s*(\d{3,4})/i);
  const ratio=resolution ? Math.max(1.3,Math.min(2,Number(resolution[1])/Number(resolution[2]))) : 16/10;
  const scale=w ? width/w : 0.009;
  const panelDiagonal=display*25.4*scale;
  const panelHeight=Math.min(depth*0.9,panelDiagonal/Math.sqrt(1+ratio*ratio));
  const panelWidth=Math.min(width-bezel*2,panelHeight*ratio);
  const lidHeight=panelHeight+chin+bezel, lidDepth=Math.max(0.033,thickness*0.29), body=thickness-lidDepth;
  const kbW=width*(p.numpad?0.93:0.83),kbD=depth*0.40;
  const padDepth=profile?.padDepth ?? .25;
  const button = 'inline-flex min-h-11 items-center gap-2 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 text-xs font-medium text-[var(--text-primary)]';
  const fallback = fallbackImage ? <div className="relative h-full"><img src={fallbackImage} alt={name + " — illustrative 3D render"} className="h-full w-full object-contain"/><p className="absolute bottom-3 start-3 rounded bg-[var(--bg-surface)] p-2 text-xs">{isAr ? "معاينة 3D ثابتة" : "Static 3D reference"}</p></div> : <div className="flex h-full items-center justify-center p-6 text-center text-sm text-[var(--text-secondary)]">{isAr ? 'تعذر عرض WebGL. راجع الأبعاد والمواصفات أدناه.' : 'WebGL is unavailable. See dimensions and specifications below.'}</div>;
  const m4=/MacBook Air 13-inch M4/i.test(name);
  return (
    <div className="bg-[var(--bg-surface)]">
      <div className="flex flex-wrap items-center gap-2 p-3">
        <button type="button" className={button} aria-pressed={open} onClick={() => setOpen(!open)}>{open ? (isAr ? 'إغلاق الشاشة' : 'Close lid') : (isAr ? 'فتح الشاشة' : 'Open lid')}</button>
        {shellOnly && <button type="button" className={button} aria-pressed={spread > 0} onClick={() => setSpread(spread ? 0 : 0.65)}>{spread ? (isAr ? 'إعادة تجميع الهيكل' : 'Reassemble shell') : (isAr ? 'فصل طبقات الهيكل' : 'Separate shell layers')}</button>}
        <button type="button" className={button} onClick={() => { setOpen(true); setSpread(0); setCameraView(0); setScreenMode('wallpaper'); setBackdrop('studio'); setReset(v => v + 1); }}><RotateCcw size={14}/>{isAr ? 'إعادة ضبط' : 'Reset view'}</button>
      </div>
      <div className="flex flex-wrap gap-2 px-3 pb-3" role="group" aria-label={isAr ? 'زوايا العرض' : 'Camera views'}>
        {cameraViews.map((view, i) => <button type="button" key={i} aria-pressed={cameraView === i} onClick={() => { setCameraView(i); setReset(v=>v+1); }} className={button + ' aria-pressed:border-[var(--accent)] aria-pressed:text-[var(--accent-text)]'}>{view.label[isAr ? 1 : 0]}</button>)}
      </div>
      {!shellOnly && <div className="flex flex-wrap items-center gap-2 px-3 pb-3" aria-label={isAr ? 'معاينة الشاشة' : 'Screen preview'}>
        {(['wallpaper','black','test'] as const).map(mode=><button type="button" key={mode} className={button+' aria-pressed:border-[var(--accent)] aria-pressed:text-[var(--accent-text)]'} onClick={()=>setScreenMode(mode)} aria-pressed={screenMode===mode}>{isAr?({wallpaper:'خلفية الجهاز',black:'شاشة مغلقة',test:'ألوان الاختبار'}[mode]):({wallpaper:'Studio wallpaper',black:'Screen off',test:'Color test'}[mode])}</button>)}
      </div>}
      <div className="flex flex-wrap gap-2 px-3 pb-3" role="group" aria-label={isAr?'خلفية الاستوديو':'Studio backdrop'}>
        {(['studio','dark','light'] as const).map(bg=><button key={bg} type="button" className={button+' aria-pressed:border-[var(--accent)]'} aria-pressed={backdrop===bg} onClick={()=>setBackdrop(bg)}>{isAr?({studio:'استوديو',dark:'خلفية داكنة',light:'خلفية فاتحة'}[bg]):({studio:'Studio',dark:'Dark backdrop',light:'Light backdrop'}[bg])}</button>)}
      </div>
      <SceneContainer key={reset} allowWeakDevice renderOnDemand className="h-[340px] w-full sm:h-[450px]" cameraPosition={cameraViews[cameraView].position} fallback={fallback} ariaLabel={name}>
        <color attach="background" args={[backdrop==='dark'?'#111318':backdrop==='light'?'#e5e5e3':'#535961']}/>
        <ambientLight intensity={0.7}/>
        <directionalLight position={[4,6,4]} intensity={1.8}/>
        <Environment resolution={64} frames={1}>
          <Lightformer intensity={3} position={[0,3,2]} scale={[5,3,1]} rotation={[-Math.PI/2,0,0]}/>
          <Lightformer intensity={1.5} position={[-3,1,3]} scale={[2,4,1]} rotation={[0,Math.PI/3,0]}/>
          <Lightformer intensity={1.8} position={[2,2,-3]} scale={[4,2,1]}/>
        </Environment>
        <OrbitControls enablePan={false} minDistance={2.4} maxDistance={9} />
        <group position={[0,-0.35,0]}>
          <RoundedBox args={[width, Math.max(0.025,body*0.40),depth]} radius={Math.min(p.radius,body*0.15)} smoothness={3} position={[0,-spread,0]}>
            <meshStandardMaterial color={p.finish} metalness={metalness} roughness={0.36}/>
          </RoundedBox>
          <RoundedBox args={[width*0.995, Math.max(0.025,body*0.58),depth*0.99]} radius={Math.min(p.radius,body*0.22)} smoothness={3} position={[0,body*0.49+spread,0]}>
            <meshStandardMaterial color={p.finish} metalness={metalness} roughness={0.34}/>
          </RoundedBox>
          {[-1,1].map(i=><RoundedBox key={i} args={[width*0.67,0.014,0.07]} radius={0.006} smoothness={2} position={[0,-body*0.22-spread-0.009,depth*0.40*i]}><meshStandardMaterial color="#17191c" roughness={0.9}/></RoundedBox>)}
          <group position={[0,body*0.8+spread,-depth/2+depth*hingeOffset]} rotation={[open ? -0.23 : Math.PI/2,0,0]}>
            <RoundedBox args={[width,lidHeight,lidDepth]} radius={Math.min(p.radius,lidDepth*0.42)} smoothness={3} position={[0,lidHeight/2,0]}><meshStandardMaterial color={p.finish} metalness={metalness} roughness={0.33}/></RoundedBox>
            <RoundedBox args={[width*0.979,lidHeight*0.982,0.012]} radius={0.005} smoothness={3} position={[0,lidHeight/2,lidDepth/2+0.002]}><meshStandardMaterial color="#101316" roughness={0.35}/></RoundedBox>
            <group position={[0,panelHeight/2+chin,lidDepth/2+0.009]}><Screen width={panelWidth} height={panelHeight} laptopId={profile?laptopId:undefined} mode={screenMode}/></group>
            {profile?.camera==='bump' && <RoundedBox args={[width*.16,.035,lidDepth]} radius={.006} smoothness={2} position={[0,lidHeight+.012,0]}><meshStandardMaterial color={p.finish} roughness={.45}/></RoundedBox>}
            {p.notch ? <mesh position={[0,lidHeight-0.06,lidDepth/2+0.012]}><boxGeometry args={[0.25,0.075,0.01]}/><meshStandardMaterial color="#0e1115" roughness={0.3}/></mesh> : <mesh position={[0,lidHeight-0.027,lidDepth/2+0.01]}><circleGeometry args={[0.012,12]}/><meshBasicMaterial color="#303844"/></mesh>}
          </group>
          {(profile?.hinge==='dual'?[-.32,.32]:[0]).map(x=><RoundedBox key={x} args={[width*(profile?.hinge==='dual'?.16:.78),Math.min(body*.60,.065),.085]} radius={.012} smoothness={2} position={[x*width,body*.78+spread,-depth/2+depth*hingeOffset]}><meshStandardMaterial color={p.dark?'#17191c':'#777f89'} metalness={.35} roughness={.36}/></RoundedBox>)}
          {hingeOffset>.07 && <RoundedBox args={[width*.96,body*.27,depth*hingeOffset*.8]} radius={.012} smoothness={2} position={[0,body*.72+spread,-depth*.43]}><meshStandardMaterial color={p.finish} roughness={.55}/></RoundedBox>}
          {profile?.translucent && [-1,1].map(side=><mesh key={side} position={[side*width*.498,body*.28,0]}><boxGeometry args={[.021,body*.34,depth*.86]}/><meshStandardMaterial color="#164b62" metalness={.25} roughness={.27}/></mesh>)}
          {(['left','right','rear'] as const).flatMap(side => portLayout.filter(port => port.side === side && !/optional|Rear \//i.test(port.labelEn)).flatMap(port=>Array.from({length:Number(port.labelEn.match(/^(\d+)×/)?.[1]??1)},(_,n)=>({...port,id:port.id+'-'+n}))).map((port, i, list) => {
            const rear = side === 'rear';
            const size = /USB-A|Type-A|HDMI|Ethernet/i.test(port.labelEn) ? .12 : /USB-C|Thunderbolt/i.test(port.labelEn) ? .085 : .045;
            const x = rear ? -width*.36 + i*width*.72/Math.max(1,list.length) : (side==='left'?-1:1)*width*.5;
            const z = rear ? -depth*.501 : -depth*.35 + i*depth*.7/Math.max(1,list.length);
            return <RoundedBox key={port.id} args={[rear?size:.016, Math.min(body*.42,.035), rear?.016:size]} radius={.003} smoothness={2} position={[x,body*.24+spread,z]}><meshStandardMaterial color="#07090d" roughness={.75}/></RoundedBox>;
          }))}
          {[-1,1].map(side => <group key={side}>{Array.from({length:12},(_,i)=><mesh key={i} position={[side*width*.455,body*.81+spread,-depth*.29+i*depth*.042]}><boxGeometry args={[.028,.004,.012]}/><meshStandardMaterial color="#121318" roughness={.8}/></mesh>)}</group>)}
          <Keyboard width={kbW} depth={kbD} y={body*0.8+spread+0.013} z={-depth*(.12-hingeOffset*.31)} numpad={p.numpad} lighting={lighting}/>
          <RoundedBox args={[width*p.pad,0.007,depth*padDepth]} radius={0.003} smoothness={3} position={[p.numpad?-width*0.1:0,body*0.8+spread+0.006,depth*0.275]}><meshStandardMaterial color={p.finish} metalness={0.26} roughness={0.62}/></RoundedBox>
          {p.trackpoint && [-1,0,1].map(i=><RoundedBox key={i} args={[width*p.pad/3-.008,.012,.052]} radius={.003} smoothness={2} position={[i*width*p.pad/3,body*.8+spread+.014,depth*(.275-padDepth/2)-.035]}><meshStandardMaterial color="#303136" roughness={.6}/></RoundedBox>)}
          {p.trackpoint && <mesh position={[0,body*0.8+spread+0.028,-depth*0.10]}><sphereGeometry args={[0.025,10,8]}/><meshStandardMaterial color="#c4262c" roughness={0.75}/></mesh>}
        </group>
      </SceneContainer>
      <div className="space-y-1 p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
        <p className="font-semibold text-[var(--text-primary)]">{isAr ? 'معاينة واقعية تقريبية مبنية على الأبعاد المنشورة — ليست CAD أصليًا.' : 'Realistic dimensional approximation — not original CAD.'}</p>
        {profile && <p className="font-medium text-[var(--text-primary)]">{isAr?profile.featureAr:profile.featureEn}</p>}
        {sourceUrl && <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-[var(--accent-text)] underline">{isAr?'الشكل والمواصفات من الشركة':'Manufacturer design reference'} <ExternalLink size={14}/></a>}
        <p dir="ltr">{dimensions} · {display}″</p>
        <p>{isAr ? 'التبريد حسب المواصفات المنشورة:' : 'Cooling from published specifications:'} {cooling}</p>
        {portLayout.length > 0 && <div className="pt-2"><p className="font-semibold">{isAr ? 'المنافذ المنشورة (المواضع تقريبية)' : 'Published ports (positions approximate)'}</p><ul className="mt-1 grid gap-1 sm:grid-cols-2">{portLayout.map(port=><li key={port.id}>{isAr ? port.labelAr : port.labelEn} — {isAr ? ({left:'يسار',right:'يمين',rear:'خلف'}[port.side]) : port.side}</li>)}</ul>{profile?.portSource && <a href={profile.portSource} target="_blank" rel="noopener noreferrer" className="text-[var(--accent-text)] underline">{isAr?'مرجع توزيع المنافذ':'Port layout reference'}</a>}</div>}
        <p>{isAr ? 'اللون والكيبورد والتفاصيل الخارجية توضيحية؛ مواضع المكونات غير المؤكدة لا تُعرض كمواقع حقيقية.' : 'Finish, keyboard and exterior details are illustrative. Unverified internal placements are not depicted as real.'}</p>
      </div>
      {m4 && !shellOnly && <div className="border-t border-[var(--hairline)] p-4">
        <p className="text-sm font-semibold">{isAr ? 'نموذج M4 ثلاثي الأبعاد مرخص من مصمم مستقل' : 'Licensed independent M4 3D model'}</p>
        <p className="my-2 text-xs text-[var(--text-secondary)]">{isAr ? 'ليس CAD رسميًا؛ يمكن استكشاف المجسم التفاعلي من Sketchfab عند الطلب.' : 'Not official CAD; explore the interactive Sketchfab model on demand.'}</p>
        <div className="flex flex-wrap gap-2"><button type="button" className={button} aria-pressed={community} onClick={()=>setCommunity(v=>!v)}>{community ? (isAr?'إغلاق العارض الخارجي':'Hide external viewer') : (isAr?'عرض نموذج M4 المرخص':'Load licensed M4 model')}</button><a href="https://sketchfab.com/3d-models/macbook-air-m4-6a33f3de64aa45af9a8781736ca16eb7" target="_blank" rel="noopener noreferrer" className={button}>ValentinoMyHero · CC BY <ExternalLink size={14}/></a></div>
        {community && <iframe title="MacBook Air M4 — ValentinoMyHero" src="https://sketchfab.com/models/6a33f3de64aa45af9a8781736ca16eb7/embed?autostart=1&autospin=0" referrerPolicy="strict-origin-when-cross-origin" allow="fullscreen; autoplay; xr-spatial-tracking" allowFullScreen className="mt-3 h-[360px] w-full rounded-lg border border-[var(--hairline)]"/>}
      </div>}
    </div>
  );
}
