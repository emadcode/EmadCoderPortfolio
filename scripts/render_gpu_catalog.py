"""Original educational board representations, not OEM CAD/photos.
Run: blender -b -t 6 -P render_gpu_catalog.py -- output_dir
"""
import bpy, math, sys, os
from mathutils import Vector
from math import sin,cos,pi
out=sys.argv[sys.argv.index('--')+1]
os.makedirs(out,exist_ok=True)
# Profiles intentionally depict illustrative board variants, not claimed actual partner SKU dimensions.
profiles=[
('gpu-rx-7700-xt','RX 7700 XT',2.80,1.16,.48,3,'radeon',.15,2),
('gpu-rx-7800-xt','RX 7800 XT',2.67,1.11,.52,2,'radeon',.08,2),
('gpu-arc-a770','ARC A770',2.69,1.12,.40,2,'arc',.14,2),
('gpu-arc-b580','ARC B580',2.72,1.13,.40,2,'arc2',.06,1),
('gpu-rtx-4060','RTX 4060',2.42,1.10,.40,2,'partner',.12,1),
('gpu-rtx-4060-ti','RTX 4060 Ti',2.44,1.12,.41,2,'fe',.10,1),
('gpu-rtx-4070-super','RTX 4070 SUPER',2.44,1.12,.42,1,'fe_dark',.09,1),
('gpu-rtx-4080-super','RTX 4080 SUPER',3.04,1.37,.61,1,'fe_dark',.10,1),
('gpu-rtx-4090','RTX 4090',3.56,1.49,.70,3,'strix',.10,1),
]
def mat(n,c,m=0,r=.48):
    a=bpy.data.materials.new(n); a.diffuse_color=(*c,1); a.use_nodes=True
    p=a.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=m;p.inputs['Roughness'].default_value=r
    return a
def apply(o,m):o.data.materials.append(m);return o
def box(n,p,s,m,bev=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=n;o.dimensions=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);apply(o,m)
    if bev:
        mod=o.modifiers.new('Rounded edge','BEVEL');mod.width=bev;mod.segments=2
        mod=o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def cyl(n,p,r,d,m,rot=(0,0,0),v=40):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d,location=p,rotation=rot);o=bpy.context.object;o.name=n;apply(o,m)
    for f in o.data.polygons:f.use_smooth=(len(f.vertices)==4)
    return o
def ring(n,p,r,w,m):
    bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=6,location=p,major_radius=r,minor_radius=w)
    o=bpy.context.object;o.name=n;apply(o,m)
    for f in o.data.polygons:f.use_smooth=True
def blade(x,y,z,r,a,m):
    # curved low-poly impeller blade, bounded within the fan opening
    pts=[(.23,0),(.43,-.23),(.81,-.20),(.97,.01),(.90,.25),(.55,.29),(.28,.17)]
    verts=[]
    for h in [0,.025]:
      for rad,ang in pts:
        theta=a+ang;verts.append((x+r*rad*cos(theta),y+r*rad*sin(theta),z+h))
    n=len(pts);faces=[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=bpy.data.meshes.new('curved impeller');mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new('Fan blade',mesh);bpy.context.collection.objects.link(o);apply(o,m)
def panel(x,y,z,r,half_x,half_y,m,style):
    # One closed shroud section with a real circular fan opening.
    vs=[];n=40
    for zz in [z-.045,z+.012]:
      for k in range(n):
        a=2*pi*k/n;dx,dy=cos(a),sin(a);b=min(half_x/max(abs(dx),.001),half_y/max(abs(dy),.001))
        vs.extend([(x+dx*(r+.027),y+dy*(r+.027),zz),(x+dx*b,y+dy*b,zz)])
    faces=[]
    for k in range(n):
      a=k*2;b=((k+1)%n)*2;t=2*n
      faces.extend([(a,b,b+1,a+1),(t+a,t+a+1,t+b+1,t+b),(a,t+a,t+b,b),(a+1,b+1,t+b+1,t+a+1)])
    mesh=bpy.data.meshes.new('Shroud section');mesh.from_pydata(vs,[],faces);mesh.update();o=bpy.data.objects.new('Solid fan shroud',mesh);bpy.context.collection.objects.link(o);apply(o,m)
def fan(x,y,z,r,style,back=False):
    cyl('Fan well',(x,y,z-.032),r+.028,.04,dark)
    ring('Machined fan rim',(x,y,z+.008),r+.006,.018,accent if style=='arc' else frame)
    for k in range(9 if style.startswith('fe') else 11):blade(x,y,z,r,2*pi*k/(9 if style.startswith('fe') else 11),blade_mat)
    cyl('Rotor hub',(x,y,z+.025),r*.25,.055,frame)
    cyl('Hub cap',(x,y,z+.056),r*.19,.007,accent if style=='arc' else dark)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def light(n,pos,power,size):
    bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=n;o.data.energy=power;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,0))
def label(txt,p,size,m,rot=(0,0,0)):
    bpy.ops.object.text_add(location=p,rotation=rot);o=bpy.context.object;o.data.body=txt;o.data.size=size;o.data.align_x='CENTER';o.data.extrude=.0006;apply(o,m)
for id,name,L,W,T,count,style,variant,power in profiles:
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    dark=mat('Charcoal polymer',(.025,.03,.038),.15,.42)
    pcb=mat('PCB',(.018,.045,.037),.22,.56)
    blade_mat=mat('Rotor graphite',(.035,.041,.052),.06,.45)
    frame=mat('Machined frame',(.27,.29,.32) if style=='fe' else (.028,.033,.04),.56 if style=='fe' else .18,.37)
    fins=mat('Aluminum fins',(.32,.35,.38),.84,.36)
    gold=mat('PCIe contacts',(.72,.43,.12),.83,.25)
    accent=mat('Trim',(.31,.035,.035) if style=='radeon' else (.065,.17,.37) if style=='arc' else (.12,.13,.15),.38,.38)
    text=mat('Printed marking',(.62,.65,.68),.1,.52)
    box('Backplate',(0,0,-T/2+.035),(L,W,.065),frame,.035)
    box('Circuit board',(0,0,-T/2+.084),(L-.08,W-.06,.027),pcb,.018)
    # visible aluminum heatsink under an open shroud
    for k in range(max(22,int(L*21))):
        x=-L/2+.09+k*(L-.18)/(max(22,int(L*21))-1)
        box('Heatsink fin',(x,0,-.005),(.018,W-.13,T-.16),fins)
    z=T/2-.04
    # perimeter and distinct endcaps, no fake third-party logos
    for y in [-W/2+.06,W/2-.06]:box('Shroud rail',(0,y,z),(L-.04,.12,.095),frame,.025)
    for x in [-L/2+.07,L/2-.07]:box('Shroud end',(x,0,z),(.14,W-.1,.095),frame,.03)
    if style=='strix':
      for n in range(9):
        block=box('Diagonal fascia',(L*.45-n*.035,0,z+.064),(.018,W*.84,.015),accent,.003);block.rotation_euler.z=-.22
      for n,col in enumerate([(.45,.01,.02),(.015,.025,.35)]):box('Accent strip',((n-.5)*L*.43,-W*.5,z-.07),(L*.43,.018,.042),mat('Livery',col),.004)
    if style=='radeon':
      box('Red edge trim',(0,-W/2-.003,z-.07),(L*.74,.014,.035),accent,.006)
    if style=='arc':
      for y in [-W/2+.035,W/2-.035]:box('Accent rim',(0,y,z+.055),(L-.2,.018,.013),accent,.006)
    # FE-style opposite-side airflow: one front and a contrasting rear fan for high-end
    if count==1:
      r=min(W*.40,L*.20);panel(-L*.25,0,z,r,L*.235,W*.47,frame,style);fan(-L*.25,0,z,r,style)
      for k in range(23):
         box('Flow-through grille',(L*.25,-W*.38+k*W*.76/22,z+.015),(L*.37,.022,.035),frame)
      # opposite fan points toward backplate, with its well visible outside the shell
      cyl('Rear fan hub',(L*.25,0,-T/2-.012),r*.23,.045,dark)
      ring('Rear fan rim',(L*.25,0,-T/2-.013),r,.018,frame)
      for k in range(9):blade(L*.25,0,-T/2-.04,r,2*pi*k/9,blade_mat)
      # diagonal metal ribs
      a=box('Diagonal frame',(0,0,z+.025),(.13,W*.9,.065),frame,.015);a.rotation_euler.z=-.28
    else:
      r=min(W*.40,(L-.18)/(count*2)*.87)
      for i in range(count):
        x=(i-(count-1)/2)*(L-.17)/count;panel(x,0,z,r,(L-.17)/count*.50,W*.47,frame,style);fan(x,0,z,r,style)
    # PCI bracket at card's left with 3 DP + HDMI schematic sockets
    box('I/O bracket',(-L/2-.025,0,0),(.075,W+.12,T+.04),fins,.012)
    for j in range(4):
      y=-W*.34+j*W*.22
      box('Display output',(-L/2-.07,y,.02),(.019,.17,.092),dark,.006)
      box('Port insert',(-L/2-.081,y,.02),(.009,.12,.042),fins)
    # edge connector and notched contacts
    box('PCIe substrate',(-L*.18,-W/2-.06,-T/2+.084),(L*.45,.13,.026),pcb)
    for i in range(35):
      if i in [8,9]:continue
      box('PCIe gold finger',(-L*.40+i*L*.012,-W/2-.105,-T/2+.102),(L*.008,.06,.008),gold)
    # distinguish power connector styles and count; illustrative placement
    for j in range(power):
      x=L*.24+j*.20
      box('Power socket',(x,W/2+.007,.03),(.16,.08,.13),dark,.006)
      for k in range(4):box('Power pin',(x-.06+k*.04,W/2+.05,.04),(.022,.009,.04),gold,.002)
    for x in [-L/2+.11,L/2-.11]:
      for y in [-W/2+.08,W/2-.08]:cyl('Shroud screw',(x,y,z+.055),.022,.008,fins,v=12)
    label(name,(0,-W/2-.015,.04),min(.12,L/len(name)*1.3),text,(pi/2,0,0))
    # Models sit horizontal like real cards in a flat-lay studio. glTF normalized by app.
    for i in range(6):
      box('Rear ventilation slot',(L*.32+i*.053,0,-T/2-.006),(.027,W*.62,.012),dark,.004)
    for x in [-L*.38,L*.05,L*.26]:
      for y in [-W*.36,W*.36]:cyl('Backplate fastener',(x,y,-T/2-.01),.024,.02,fins,v=10)
    for k in range(3):
      cyl('Heatpipe',(-L*.04,W*.45,-.035+k*.032),.015,L*.83,mat('Nickel',(.23,.18,.13),.78,.29),(0,pi/2,0),16)
    # Batch the delivered GLB by material for a low draw-call count.
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.convert(target='MESH')
    batches={}
    for o in list(bpy.context.scene.objects):
      if o.type=='MESH' and o.data.materials:
        batches.setdefault(o.data.materials[0].name,[]).append(o)
    for group in batches.values():
      if len(group)<2:continue
      bpy.ops.object.select_all(action='DESELECT')
      for o in group:o.select_set(True)
      bpy.context.view_layer.objects.active=group[0];bpy.ops.object.join()
    bpy.ops.object.select_all(action='DESELECT')
    model_objects=list(bpy.context.scene.objects)
    # export with evaluated bevels; no external textures.
    bpy.ops.export_scene.gltf(filepath=os.path.join(out,id+'.glb'),export_format='GLB',export_apply=True,export_cameras=False,export_lights=False)
    floor=mat('Studio background',(.11,.145,.19),.12,.85)
    box('Stage',(0,0,-T/2-.13),(200,200,.12),floor)
    bpy.ops.object.camera_add(location=(L*.65,-L*1.23,L*1.42));cam=bpy.context.object;aim(cam,(0,0,0));cam.data.type='ORTHO';cam.data.ortho_scale=L*1.42;bpy.context.scene.camera=cam
    light('Key',(-3,-4,5),590,4.5);light('Fill',(4,-1,3.2),380,3);light('Rim',(0,3,4),650,3)
    scene=bpy.context.scene;scene.world.color=(.27,.27,.27)
    scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=False
    scene.render.resolution_x=680;scene.render.resolution_y=425;scene.render.resolution_percentage=100
    scene.view_settings.view_transform='AgX'
    scene.render.image_settings.file_format='PNG';scene.render.filepath=os.path.join(out,id+'.png');bpy.ops.render.render(write_still=True)
    print('DONE',id,flush=True)
