"""Original illustrative catalog renders. Blender 4.3 / no third-party assets.
Run with blender -b -t 4 --python scripts/render-laptop-studio.py -- <catalog-json> <output-dir> [id].
Dimensions are published values; visual finishes, layout and positions are illustrative, not OEM CAD.
"""
import bpy, math, json, sys, os, re
from mathutils import Vector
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
def style(d):
 n=d['name'].lower();g=d['category']=='gaming';
 if 'macbook' in n:return (.57,.62,.68),.43,False,True,False
 if 'thinkpad' in n:return (.035,.037,.042),.34,False,False,True
 if 'surface' in n:return (.48,.54,.60),.40,False,False,False
 if 'galaxy' in n:return (.35,.39,.45),.40,False,False,False
 if 'zenbook' in n:return (.105,.155,.22),.38,False,False,False
 if 'razer' in n:return (.025,.032,.035),.38,False,False,False
 if 'loq' in n:return (.17,.20,.24),.31,True,False,False
 if 'cyborg' in n:return (.055,.075,.105),.29,True,False,False
 if 'tuf' in n:return (.075,.095,.125),.29,True,False,False
 if 'nitro' in n:return (.075,.08,.095),.31,True,False,False
 if 'gigabyte' in n:return (.085,.10,.12),.30,True,False,False
 if 'dell' in n:return (.28,.31,.35),.35,d['screen']>15,False,False
 if 'hp' in n:return (.32,.35,.39),.32,True,False,False
 return (.16,.18,.21),.34,g,False,False
def screen_material(accent):
 m=mat('Original abstract display',(.055,.12,.24),.08,.23); p=m.node_tree.nodes.get('Principled BSDF');nodes=m.node_tree.nodes;link=m.node_tree.links
 tex=nodes.new('ShaderNodeTexCoord');sep=nodes.new('ShaderNodeSeparateXYZ');link.new(tex.outputs['Generated'],sep.inputs[0]);noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=2.1;noise.inputs['Detail'].default_value=2;link.new(tex.outputs['Generated'],noise.inputs['Vector']);ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.20;ramp.color_ramp.elements[0].color=(.012,.025,.062,1);ramp.color_ramp.elements[1].position=.8;ramp.color_ramp.elements[1].color=(*accent,1);mid=ramp.color_ramp.elements.new(.46);mid.color=(.035,.13,.23,1);link.new(noise.outputs['Fac'],ramp.inputs[0]);link.new(ramp.outputs[0],p.inputs['Base Color']);link.new(ramp.outputs[0],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=.45;return m
def render(d):
 bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
 n=d['name'].lower();rgb,pad,num,notch,track=style(d);dims=list(map(float,re.findall(r'\d+(?:\.\d+)?',d['dim'])));w=3.15;dep=w*dims[1]/dims[0];th=w*dims[2]/dims[0];body=th*.73;lid=th*.27;top=body
 ratio=16/10 if any(x in d['display'] for x in ['1920×1200','2560×1600','2560×1664','2304×1536','3:2','FHD+']) else 16/9
 if '2304×1536' in d['display']:ratio=1.5
 diag=d['screen']*25.4*w/dims[0];ph=min(dep*.94,diag/math.sqrt(1+ratio*ratio));pw=min(w*.95,ph*ratio);lh=ph+.11
 metal=mat('Chassis',rgb,.65,.34);edge=mat('Edge',tuple(min(1,v*1.1+.015) for v in rgb),.62,.28);black=mat('Keyboard',(.025,.032,.041),.08,.5);keys=mat('Keycaps',(.045,.055,.07),.1,.45);legend=mat('Key legends',(.72,.78,.84),0,.65);rubber=mat('Rubber',(.018,.022,.028),0,.8);glass=mat('Glass bezel',(.008,.013,.02),.12,.28);red=mat('Trackpoint',(.65,.012,.025),0,.6);port=mat('Dark recessed sockets',(.006,.009,.013),0,.75)
 accent=(.16,.43,.66) if 'gaming' not in d['category'] else (.24,.30,.68);display=screen_material(accent)
 box('Lower cover',(0,0,body*.27),(w,dep,body*.52),metal,.027);box('Keyboard deck',(0,0,body*.755),(w*.997,dep*.995,body*.48),edge,.024)
 box('Front seam',(0,-dep*.502,body*.46),(w*.95,.013,.009),rubber,.003)
 for v in [-1,1]:
  box('Rubber foot',(0,v*dep*.39,-.008),(w*.68,.07,.025),rubber,.012)
  box('Hinge', (v*w*.33,dep*.43,body+.008),(w*.19,.12,.10),metal,.025)
 # keys: 6 rows, single wide space, distinct numpad where form factor warrants.
 rows=[['esc']+[f'F{i}' for i in range(1,13)]+['del'],list('`1234567890-=')+['back'],['tab']+list('QWERTYUIOP[]')+['\\'],['caps']+list('ASDFGHJKL;\'')+['enter'],['shift']+list('ZXCVBNM,./')+['shift'],['ctrl','fn','alt','space','alt','ctrl','←','↑','↓','→']]
 kbw=w*(.91 if num else .84);main=kbw*(.75 if num else 1);kbd=dep*.44;center=dep*.15
 for r,row in enumerate(rows):
  weights=[4.8 if k=='space' else 1.6 if k in ('tab','caps','shift','enter','back') else 1 for k in row];x=-kbw/2
  for k,weight in zip(row,weights):
   kw=main*weight/sum(weights);y=center+kbd/2-(r+.5)*kbd/6;cx=x+kw/2;box('Key '+k,(cx,y,top+.012),(kw*.88,kbd/6*.84,.027),keys,.012)
   if k!='space':text('Legend',k,(cx,y,top+.027),min(kw*.29,.038),legend)
   x+=kw
 if num:
  for r,row in enumerate([['num','/','*'],['7','8','9'],['4','5','6'],['1','2','3'],['0','.','+'],['-','del','↵']]):
   for c,k in enumerate(row):
    kw=kbw*.23/3;x=kbw*.27+(c+.5)*kw;y=center+kbd/2-(r+.5)*kbd/6;box('Numpad '+k,(x,y,top+.012),(kw*.88,kbd/6*.84,.027),keys,.012);text('Legend',k,(x,y,top+.027),.03,legend)
 if track:cylinder('Trackpoint',(-w*.025,center-.035,top+.032),.026,.025,red)
 box('Precision touchpad',(-w*.10 if num else 0,-dep*.277,top+.004),(w*pad,dep*.25,.014),metal,.016)
 # speaker grilles and rear ventilation not presented as exact placement
 for x in [-w*.42,w*.42]:
  for j in range(14):box('Speaker perforation',(x,dep*.36-j*.041,top+.005),(.025,.012,.007),rubber,.002)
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
 hinge=bpy.data.objects.new('Lid pivot',None);s.collection.objects.link(hinge);hinge.location=(0,dep*.45,top+.025);hinge.rotation_euler=(-math.radians(13),0,0)
 box('Display lid',(0,0,lh/2),(w,lid,lh),metal,.025,hinge);box('Display bezel',(0,-lid*.52,lh/2),(w*.984,.013,lh*.985),glass,.01,hinge);box('Active display',(0,-lid*.52-.009,ph/2+.045),(pw,.009,ph),display,.004,hinge)
 if notch:box('Camera notch',(0,-lid*.56-.014,lh-.051),(.25,.007,.07),glass,.008,hinge)
 else:cylinder('Webcam',(0,-lid*.56-.014,lh-.027),.013,.006,port,(math.pi/2,0,0),hinge)
 # studio floor, lighting and camera
 floor=mat('Studio floor',(.095,.12,.15),.05,.53);box('Floor',(0,0,-.07),(200,200,.05),floor,0)
 s.world=bpy.data.worlds.new('Studio environment');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.28,.36,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.32
 light('Key',(-3,-4,6),650,5,(.83,.90,1),(0,0,.6));light('Fill',(4,-2,4),430,4,(1,.91,.82),(0,0,.6));light('Rim',(2,4,5),900,3,(.66,.81,1),(0,0,.8));
 bpy.ops.object.camera_add(location=(4.1,-6.5,4.3));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.05))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=6.1;s.camera=cam
 s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=False;s.cycles.max_bounces=5;s.render.resolution_x=720;s.render.resolution_y=480;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.filepath=os.path.join(out,d['id']+'.png');s.view_settings.view_transform='AgX';s.render.film_transparent=False
 bpy.ops.render.render(write_still=True)
 if '--overview-only' in args:return
 cam.location=(0,-5.5,7);cam.rotation_euler=(Vector((0,-dep*.08,.12))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=3.8
 s.render.filepath=os.path.join(out,d['id']+'-keyboard.png');s.cycles.samples=32
 bpy.ops.render.render(write_still=True)
for d in devices:render(d)
