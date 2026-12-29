import * as THREE from 'three';
export type LaptopScreenMode = 'wallpaper' | 'specs' | 'test' | 'off';

/** Original, deterministic display art, not manufacturer wallpaper or a calibrated display test. */
export function createLaptopScreenArt(modelId: string): { wallpaper: THREE.CanvasTexture; test: THREE.CanvasTexture } {
  let seed=2166136261;
  for(const ch of modelId)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
  const hue=seed%360;
  const canvas=document.createElement('canvas');canvas.width=800;canvas.height=500;
  const ctx=canvas.getContext('2d')!;
  const base=ctx.createLinearGradient(0,0,800,500);
  base.addColorStop(0,`hsl(${hue},34%,12%)`);
  base.addColorStop(.56,`hsl(${(hue+46)%360},55%,27%)`);
  base.addColorStop(1,`hsl(${(hue+104)%360},54%,12%)`);
  ctx.fillStyle=base;ctx.fillRect(0,0,800,500);
  for(let i=0;i<6;i++){
    const x=100+(seed%87)+i*142,y=340+Math.sin(i+seed%5)*122;
    const g=ctx.createRadialGradient(x,y,6,x,y,260);
    g.addColorStop(0,`hsla(${(hue+36*i)%360},75%,62%,.46)`);
    g.addColorStop(1,`hsla(${(hue+36*i)%360},65%,42%,0)`);
    ctx.fillStyle=g;ctx.fillRect(0,0,800,500);
  }
  ctx.lineWidth=1.3;
  for(let i=0;i<18;i++){
    ctx.beginPath();ctx.moveTo(-20,230+i*10);
    ctx.bezierCurveTo(220,20+i*12,490,520-i*7,840,90+i*11);
    ctx.strokeStyle=`hsla(${(hue+75)%360},80%,88%,${.07+i*.002})`;ctx.stroke();
  }
  const testCanvas=document.createElement('canvas');testCanvas.width=800;testCanvas.height=500;
  const t=testCanvas.getContext('2d')!;
  ['#fff','#ff0','#0ff','#0f0','#f0f','#f00','#00f','#000'].forEach((c,i)=>{t.fillStyle=c;t.fillRect(i*100,0,100,370)});
  for(let i=0;i<16;i++){const v=Math.round(i*255/15);t.fillStyle=`rgb(${v},${v},${v})`;t.fillRect(i*50,370,50,130)}
  const texture=(src:HTMLCanvasElement)=>{const tex=new THREE.CanvasTexture(src);tex.colorSpace=THREE.SRGBColorSpace;tex.flipY=false;tex.anisotropy=2;return tex;};
  return {wallpaper:texture(canvas),test:texture(testCanvas)};
}
