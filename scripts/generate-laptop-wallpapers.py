"""Original wallpaper art textures. No vendor wallpapers or logos."""
import json, math
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]
profiles=json.loads((root/'apps/web/src/lib/laptopVisualProfiles.json').read_text())
out=root/'apps/web/public/images/hardware/wallpapers';out.mkdir(parents=True,exist_ok=True)
def rgb(c):return np.array([int(c[i:i+2],16) for i in (1,3,5)],dtype=float)
w,h=720,480
x,y=np.meshgrid(np.linspace(-1.5,1.5,w),np.linspace(-1,1,h))
for i,(id,p) in enumerate(profiles.items()):
 a,b=map(rgb,p['colors']);base=b*.30
 rot=(i%5-2)*.19;u=x*np.cos(rot)+y*np.sin(rot);v=-x*np.sin(rot)+y*np.cos(rot)
 if p['wallpaper']=='petals':
  r=np.hypot(u*.80,v);theta=np.arctan2(v,u)
  z=.48+.42*np.cos(11*r-2.8*np.sin(theta*3)+i*.17);z*=np.exp(-r*.48)
 elif p['wallpaper']=='waves':
  z=.5+.42*np.sin(7*v+2.6*np.sin(2*u+i*.4));z*=.66+.28*np.cos(u*1.9)
 elif p['wallpaper']=='shards':
  z=np.clip(1-np.abs(((u*.7+v*1.6+i*.18)%1.55)-.72)*4,0,1)*.8+.15
  z*=.65+.35*np.cos(v*2+u)
 elif p['wallpaper']=='circuit':
  z=.15+.75*np.exp(-np.abs(np.sin(8*u+2*np.sign(v)*np.sin(v*2)))*6)
  z*=.65+.27*np.sin(v*5+u*4)
 else:
  z=.5+.47*np.sin(v*6+2.5*np.cos(u*1.7+i*.2));z=np.clip(z,0,1)**1.8
 z=np.clip(z,0,1); glow=np.exp(-((x+.46)**2+(y+.3)**2)*.85)
 img=base[None,None,:]+(a-base)[None,None,:]*z[:,:,None]*.83+b[None,None,:]*glow[:,:,None]*.19
 img=np.clip(img,0,255).astype('uint8')
 Image.fromarray(img).save(out/(id+'.webp'),quality=85,method=6)
