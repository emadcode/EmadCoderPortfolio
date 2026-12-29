import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { keyboardLayouts, keyboardKeyRects, createLaptopKeycapGeometry } from './laptopKeycaps.js';

describe('model-specific physical keycaps',()=>{
  it('covers all 39 dedicated laptop ID layouts without generic fallbacks',()=>{
    expect(Object.keys(keyboardLayouts)).toHaveLength(39);
    expect(keyboardKeyRects('not-a-model')).toEqual([]);
    for(const id of Object.keys(keyboardLayouts)){
      const keys=keyboardKeyRects(id);
      expect(keys.length).toBeGreaterThan(60);
      expect(keys.every(k=>k.x>=0&&k.y>=0&&k.width>0&&k.height>0&&k.x+k.width<=1024&&k.y+k.height<=448)).toBe(true);
    }
  });
  it('retains numeric keypad only on the appropriate laptop',()=>{
    expect(keyboardKeyRects('lap-loq-15irx9').length).toBeGreaterThan(keyboardKeyRects('lap-macbook-air-m3-13').length);
    expect(keyboardLayouts['lap-thinkpad-e14-g5'].numpad).toBe(false);
  });
  it('merges raised geometry within the keyboard footprint',()=>{
    const bounds=new THREE.Box3(new THREE.Vector3(-1,.13,-.5),new THREE.Vector3(1,.13,.5));
    const g=createLaptopKeycapGeometry('lap-loq-15irx9',bounds)!;
    g.computeBoundingBox();
    expect(g.boundingBox!.min.x).toBeGreaterThan(-1);
    expect(g.boundingBox!.max.z).toBeLessThan(.5);
    expect(g.boundingBox!.max.y).toBeGreaterThan(.13);
    g.dispose();
    expect(createLaptopKeycapGeometry('unknown',bounds)).toBeNull();
  });
});
