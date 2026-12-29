from pathlib import Path
import numpy as np, hashlib, colorsys, sys
from PIL import Image
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True, exist_ok=True)
y,x=np.mgrid[0:1:512j,0:1:1024j]
for p in src.glob('*.glb'):
    h=int(hashlib.sha256(p.stem.encode()).hexdigest()[:8],16)/2**32
    a=np.array(colorsys.hsv_to_rgb(h,.70,.80));b=np.array(colorsys.hsv_to_rgb((h+.17)%1,.72,.55))
    wave=np.sin((x*1.4+y*.7+np.sin(y*4.3+h*5)*.24+h)*6.4)
    folds=np.exp(-((wave-.25)*2.1)**2)
    grad=np.clip(.25+.55*x-.22*y+.21*folds,0,1)
    rgb=(.045+.22*(1-y))[...,None]*(b+.15)+grad[...,None]*a*.85
    rgb+=np.exp(-((x-.68)**2+(y-.32)**2)*4)[...,None]*b*.28
    rgb+=np.maximum(0,np.cos((x*1.4+y*.7+np.sin(y*4.3+h*5)*.24+h)*6.4))[...,None]**7*.07
    Image.fromarray(np.uint8(np.clip(rgb,0,1)*255)).save(out/(p.stem+'.png'))
