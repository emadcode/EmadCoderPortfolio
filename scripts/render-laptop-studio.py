"""Original illustrative catalog renders. Blender 4.3 / no third-party assets.
Run with blender -b -t 4 --python scripts/render-laptop-studio.py -- <catalog-json> <output-dir> [id].
Dimensions are published values; visual finishes, layout and positions are illustrative, not OEM CAD.
"""
import bpy, math, json, sys, os, re
from mathutils import Vector
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PROFILES=json.loads((ROOT/"apps/web/src/lib/laptopVisualProfiles.json").read_text())
def rgb(c):
 return tuple((int(c[i:i+2],16)/255)**2.2 for i in (1,3,5))
args=sys.argv[sys.argv.index('--')+1:]; devices=json.load(open(args[0])); out=args[1]; os.makedirs(out,exist_ok=True)
if len(args)>2 and not args[2].startswith('--'): devices=[d for d in devices if d['id']==args[2]]
def mat(name, rgb, metal=0, rough=.45, emission=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if emission: p.inputs['Emission Color'].default_value=(*rgb,1);p.inputs['Emission Strength'].default_value=emission
 return m
def box(name, loc, dims, m, bevel=.008, parent=None):
 bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.location=loc
 if parent:o.parent=parent
 if bevel:
  b=o.modifiers.new('Machined edges','BEVEL');b.width=min(bevel,min(dims)*.45);b.segments=3;b=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 o.data.materials.append(m);return o
def cylinder(name,loc,r,depth,m,rot=(0,0,0),parent=None):
 bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=depth);o=bpy.context.object;o.name=name;o.location=loc;o.rotation_euler=rot;o.data.materials.append(m)
 if parent:o.parent=parent
 return o
def text(name,label,loc,size,m,parent=None):
 bpy.ops.object.text_add();o=bpy.context.object;o.name=name;o.data.body=label;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=size;o.location=loc;o.data.materials.append(m)
 if parent:o.parent=parent
 return o
def light(name, loc, power,size,color,target):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def screen_material(device):
 m=mat('Original model wallpaper',(.05,.08,.12),.0,.28)
 p=m.node_tree.nodes.get('Principled BSDF');nodes=m.node_tree.nodes;link=m.node_tree.links
 # Display plane has X/Z coordinates; generated texture is mapped explicitly.
 coord=nodes.new('ShaderNodeTexCoord');separate=nodes.new('ShaderNodeSeparateXYZ');link.new(coord.outputs['Generated'],separate.inputs[0])
 combine=nodes.new('ShaderNodeCombineXYZ');link.new(separate.outputs['X'],combine.inputs['X']);link.new(separate.outputs['Z'],combine.inputs['Y'])
 image=nodes.new('ShaderNodeTexImage');image.image=bpy.data.images.load(str(ROOT/'apps/web/public/images/hardware/wallpapers'/(device['id']+'.webp')));link.new(combine.outputs[0],image.inputs['Vector'])
 link.new(image.outputs['Color'],p.inputs['Base Color']);link.new(image.outputs['Color'],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=.8
 return m
def render(d):
 bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
 n=d['name'].lower();profile=PROFILES[d['id']];finish=rgb(profile['finish']);pad=profile['pad'];num=profile['keyboard']=='numeric';notch=profile['camera']=='notch';track=profile['trackpoint'];dims=list(map(float,re.findall(r'\d+(?:\.\d+)?',d['dim'])));w=3.15;dep=w*dims[1]/dims[0];th=w*dims[2]/dims[0];body=th*.73;lid=th*.27;top=body
 res=re.search(r'(\d{3,4})[×x](\d{3,4})',d['display']);ratio=float(res.group(1))/float(res.group(2)) if res else (1.6 if 'FHD+' in d['display'] or 'AMOLED' in d['display'] else 16/9)
 diag=d['screen']*25.4*w/dims[0];ph=min(dep*.94,diag/math.sqrt(1+ratio*ratio));pw=min(w-2*profile['bezel'],ph*ratio);lh=ph+profile['chin']+profile['bezel']
 metal=mat('Chassis',finish,.67 if profile['metal'] else .16,.36 if profile['metal'] else .52);edge=mat('Edge',tuple(min(1,v*1.08+.005) for v in finish),.56 if profile['metal'] else .14,.38);black=mat('Keyboard',(.025,.032,.041),.08,.5);keys=mat('Keycaps',(.045,.055,.07),.1,.45);legend=mat('Key legends',(.72,.78,.84),0,.65);rubber=mat('Rubber',(.018,.022,.028),0,.8);glass=mat('Glass bezel',(.008,.013,.02),.12,.28);red=mat('Trackpoint',(.65,.012,.025),0,.6);port=mat('Dark recessed sockets',(.006,.009,.013),0,.75)
 display=screen_material(d);hingeY=dep*.5-profile['rear']*dep;rad=profile['radius'];emission={'white':(.8,.85,.91),'blue':(.025,.3,1),'amber':(1,.35,.025),'green':(.08,.85,.24),'violet':(.5,.09,1)}.get(profile['backlight']);glow=mat('Illustrative keyboard backlight',emission,0,.5,.65) if emission else black
 box('Lower cover',(0,0,body*.27),(w,dep,body*.52),metal,rad);box('Keyboard deck',(0,0,body*.755),(w*.997,dep*.995,body*.48),edge,rad)
 box('Front seam',(0,-dep*.502,body*.46),(w*.95,.013,.009),rubber,.003)
 for v in [-1,1]:
  box('Rubber foot',(0,v*dep*.39,-.008),(w*.68,.07,.025),rubber,.012)
  if profile['hinge']=='dual':box('Hinge', (v*w*.33,hingeY,body+.008),(w*.16,.12,min(.09,body*.6)),metal,.019)
 if profile['hinge']=='bar':box('Full-width hinge',(0,hingeY,body+.005),(w*.78,.065,min(.064,body*.6)),black,.014)
 if profile['rear']>.07:box('Rear I/O shelf',(0,dep*.43,body*.81),(w*.94,dep*.12,body*.29),metal,.018)
 if profile['translucent']:
  accent=mat('Translucent-look cyan polymer',(.025,.12,.18),.22,.28)
  for side in [-1,1]:box('Translucent side accent',(side*w*.495,0,body*.35),(.025,dep*.86,body*.35),accent,.01)
 # keys: 6 rows, single wide space, distinct numpad where form factor warrants.
 rows=[['esc']+[f'F{i}' for i in range(1,13)]+['del'],list('`1234567890-=')+['back'],['tab']+list('QWERTYUIOP[]')+['\\'],['caps']+list('ASDFGHJKL;\'')+['enter'],['shift']+list('ZXCVBNM,./')+['shift'],['ctrl','fn','alt','space','alt','ctrl','←','↑','↓','→']]
 kbw=w*(.91 if num else .84);main=kbw*(.75 if num else 1);kbd=dep*.40;center=dep*.12-profile['rear']*dep*.31
 box('Keyboard inset',(0,center,top+.002),(kbw*1.025,kbd*1.055,.012),black,.014)
 for r,row in enumerate(rows):
  weights=[4.8 if k=='space' else 1.6 if k in ('tab','caps','shift','enter','back') else 1 for k in row];x=-kbw/2
  for k,weight in zip(row,weights):
   kw=main*weight/sum(weights);y=center+kbd/2-(r+.5)*kbd/6;cx=x+kw/2;box('Key '+k,(cx,y,top+.012),(kw*.88,kbd/6*.84,.022),keys,.007)
   if emission:box('Key rim',(cx,y,top+.002),(kw*.91,kbd/6*.87,.005),glow,.002)
   if k!='space':text('Legend',k,(cx,y,top+.027),min(kw*.29,.038),legend)
   x+=kw
 if num:
  for r,row in enumerate([['num','/','*'],['7','8','9'],['4','5','6'],['1','2','3'],['0','.','+'],['-','del','↵']]):
   for c,k in enumerate(row):
    kw=kbw*.23/3;x=kbw*.27+(c+.5)*kw;y=center+kbd/2-(r+.5)*kbd/6;box('Numpad '+k,(x,y,top+.012),(kw*.88,kbd/6*.84,.027),keys,.012);text('Legend',k,(x,y,top+.027),.03,legend)
 if track:cylinder('Trackpoint',(-w*.025,center-.035,top+.032),.026,.025,red)
 padY=-dep*.275;padX=-w*.10 if num else 0;box('Touchpad seam',(padX,padY,top+.003),(w*pad+.018,dep*profile['padDepth']+.015,.009),black,.016);box('Precision touchpad',(padX,padY,top+.009),(w*pad,dep*profile['padDepth'],.016),metal,.014)
 if track:
  for j in [-1,0,1]:box('TrackPoint button',(j*w*pad/3,padY+dep*profile['padDepth']/2+.037,top+.013),(w*pad/3-.009,.06,.017),keys,.005)
 # speaker grilles and rear ventilation not presented as exact placement
 if 'macbook' not in n:
  for x in [-w*.45,w*.45]:
   for j in range(12):box('Illustrative speaker perforation',(x,dep*.32-j*.031,top+.005),(.02,.012,.007),rubber,.002)
 if d['category']=='gaming' or 'precision' in n:
  for j in range(22):box('Rear vent',(-w*.4+j*w*.8/21,dep*.501,body*.48),(.065,.011,.026),port,.003)
 # side ports: only verified side assignments; approximate ordering/shapes. No invented placement on unverified models.
 for side in ['left','right']:
  x=(-1 if side=='left' else 1)*w*.50;ps=[p for p in (d.get('ports') or []) if p['side']==side and 'Rear /' not in p['labelEn'] and 'optional' not in p['labelEn']]
  for j,p in enumerate(ps):
   label=p['labelEn'].lower();count=2 if label.startswith('2×') else 1; y=dep*.35-j*dep*.58/max(1,len(ps))
   for k in range(count):
    yy=y-k*.12;size=.125 if ('usb-a' in label or 'type-a' in label or 'hdmi' in label) else .09 if ('usb-c' in label or 'thunderbolt' in label) else .15 if 'ethernet' in label else .04
    box('Reference connector '+label,(x,yy,body*.50),(.016,size,min(body*.42,.04)),port,.005)
 # lid coordinate system local X, Y thickness, Z height; front faces -Y
 hinge=bpy.data.objects.new('Lid pivot',None);s.collection.objects.link(hinge);hinge.location=(0,hingeY,top+.025);hinge.rotation_euler=(-math.radians(10 if profile['camera']=='notch' else 15),0,0)
 box('Display lid',(0,0,lh/2),(w,lid,lh),metal,rad,hinge);box('Display bezel',(0,-lid*.52,lh/2),(w*.984,.013,lh*.985),glass,.01,hinge);box('Active display',(0,-lid*.52-.009,ph/2+profile['chin']),(pw,.009,ph),display,.004,hinge)
 if profile['camera']=='bump':box('Camera raised lip',(0,0,lh+.015),(.48,lid,.04),metal,.008,hinge)
 if notch:box('Camera notch',(0,-lid*.56-.014,lh-.051),(.25,.007,.07),glass,.008,hinge)
 else:cylinder('Webcam',(0,-lid*.56-.014,lh-.027),.013,.006,port,(math.pi/2,0,0),hinge)
 # studio floor, lighting and camera
 floor=mat('Studio floor',(.18,.19,.21),.02,.67);box('Floor',(0,0,-.07),(200,200,.05),floor,0)
 s.world=bpy.data.worlds.new('Studio environment');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.28,.36,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.32
 light('Key',(-3,-4,6),650,5,(.83,.90,1),(0,0,.6));light('Fill',(4,-2,4),430,4,(1,.91,.82),(0,0,.6));light('Rim',(2,4,5),900,3,(.66,.81,1),(0,0,.8));
 angle=math.radians(profile['angle']);bpy.ops.object.camera_add(location=(math.sin(angle)*7,-math.cos(angle)*7,3.8));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.04))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=6.05;s.camera=cam
 s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=False;s.cycles.max_bounces=5;s.render.resolution_x=720;s.render.resolution_y=480;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.filepath=os.path.join(out,d['id']+'.png');s.view_settings.view_transform='AgX';s.render.film_transparent=False
 bpy.ops.render.render(write_still=True)
 if '--overview-only' in args:return
 cam.location=(0,-5.5,7);cam.rotation_euler=(Vector((0,-dep*.08,.12))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=3.8
 s.render.filepath=os.path.join(out,d['id']+'-keyboard.png');s.cycles.samples=20
 bpy.ops.render.render(write_still=True)
for d in devices:render(d)
