import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import layouts from './laptopKeyboardLayouts.json';

type Layout = { numpad: boolean; zeroLattice: boolean };
export const keyboardLayouts: Record<string, Layout> = layouts;
export type KeyRect = { x: number; y: number; width: number; height: number };
const W = 1024, H = 448;
// Mirrors the existing model-specific keyboard atlas in generate_laptop_glbs.py.
const rows = [
  ['ESC','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','DEL'],
  ['~','1','2','3','4','5','6','7','8','9','0','-','=','BKSP'],
  ['TAB','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
  ['CAPS','A','S','D','F','G','H','J','K','L',';',"'","ENTER"],
  ['SHIFT','Z','X','C','V','B','N','M',',','.','/','SHIFT'],
  ['CTRL','FN','WIN','ALT','SPACE','ALT','←','↑↓','→'],
];
const numeric = [['NUM','/','*','-'],['7','8','9','+'],['4','5','6',''],['1','2','3','ENT'],['0','.','','']];
export function keyboardKeyRects(modelId: string): KeyRect[] {
  const layout = keyboardLayouts[modelId];
  if (!layout) return []; // Never substitute another device's keyboard.
  const right = layout.numpad ? Math.trunc(W * .77) : W - 28;
  const height = (H - 56) / rows.length;
  const keys: KeyRect[] = [];
  rows.forEach((row, r) => {
    const weights = row.map(k => k === 'SPACE' ? 2.6 : ['BKSP','ENTER','SHIFT','CAPS'].includes(k) ? 1.75 : ['TAB','CTRL'].includes(k) ? 1.3 : 1);
    const total = weights.reduce((a,b)=>a+b,0);
    let x=30;
    row.forEach((_,i)=>{
      const kw=(right-40)*weights[i]/total;
      const left=Math.trunc(x), top=Math.trunc(26+r*height);
      keys.push({x:left,y:top,width:Math.trunc(x+kw-(layout.zeroLattice?3:6))-left,height:Math.trunc(top+height-(layout.zeroLattice?4:7))-top});
      x+=kw;
    });
  });
  if (layout.numpad) {
    const start=right+18, width=(W-28-start)/4, h=(H-56)/numeric.length;
    numeric.forEach((row,r)=>row.forEach((label,c)=>{
      if(!label)return;
      const x=Math.trunc(start+c*width),y=Math.trunc(26+r*h);
      keys.push({x,y,width:Math.trunc(start+(c+1)*width-6)-x,height:Math.trunc(y+h-7)-y});
    }));
  }
  return keys;
}

/** Bevelled caps follow the existing GLB atlas and deck bounds; one merged draw call. */
export function createLaptopKeycapGeometry(modelId: string, bounds: THREE.Box3): THREE.BufferGeometry | null {
  const keys=keyboardKeyRects(modelId);
  const sx=bounds.max.x-bounds.min.x, sz=bounds.max.z-bounds.min.z;
  if(!keys.length || !Number.isFinite(sx+sz) || sx<=0 || sz<=0) return null;
  const geometries=keys.map(k=>{
    const w=k.width/W*sx, d=k.height/H*sz, h=.0085;
    const x=bounds.min.x+(k.x+k.width/2)/W*sx;
    const z=bounds.min.z+(k.y+k.height/2)/H*sz;
    const g=new RoundedBoxGeometry(w,h,d,1,.0025);
    g.translate(x,bounds.max.y+h/2+.0003,z);
    const pos=g.getAttribute('position'), uv=g.getAttribute('uv');
    for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)-bounds.min.x)/sx,(pos.getZ(i)-bounds.min.z)/sz);
    return g;
  });
  const merged=mergeGeometries(geometries,false);
  geometries.forEach(g=>g.dispose());
  return merged;
}
