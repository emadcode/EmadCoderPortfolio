"""Render the repository's dedicated reference-based GLBs, not photographs."""
import bpy, math, sys, json
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
src=Path(args[0]).resolve(); out=Path(args[1]).resolve(); out.mkdir(parents=True,exist_ok=True)
paths=sorted(src.glob('*.glb'))
if len(args)>3: paths=[p for p in paths if p.stem in args[3:]]
def aim(o,t): o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,pos,power,size,target,color):
    data=bpy.data.lights.new(name,'AREA'); data.energy=power; data.shape='DISK'; data.size=size; data.color=color
    o=bpy.data.objects.new(name,data); bpy.context.scene.collection.objects.link(o); o.location=pos; aim(o,target)
def render(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(path))
    objs=[o for o in s.objects if o.type=='MESH']
    # Only assembled enclosure is visible in a product photograph.
    visible=('bottom_cover','bottom_screws','chassis_base','keyboard_deck','hinges','lid_assembly','ports_','ventilation')
    for o in objs:
        if not any(o.name.startswith(n) for n in visible): o.hide_render=True
    pts=[o.matrix_world @ Vector(v) for o in objs if not o.hide_render for v in o.bound_box]
    mn=Vector(tuple(min(p[i] for p in pts) for i in range(3))); mx=Vector(tuple(max(p[i] for p in pts) for i in range(3)))
    center=(mn+mx)/2; width=mx.x-mn.x
    for mat in bpy.data.materials:
        if not mat.use_nodes: continue
        bs=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if not bs: continue
        if mat.name.startswith('display_screen'):
            wall=Path(args[2]).resolve()/(path.stem+'.png')
            if wall.exists():
                tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(wall));mat.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color']);mat.node_tree.links.new(tex.outputs['Color'],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.65
        if mat.name.startswith(('chassis_base','deck_surface','lid_metal')):
            bs.inputs['Roughness'].default_value=min(.58,bs.inputs['Roughness'].default_value)
    # Physical keycaps follow each GLB's keyboard UV atlas.
    keyboard=next((o for o in objs if any(m and m.name.startswith('keyboard_tex') for m in o.data.materials)),None)
    if keyboard:
        mat_idx=next(i for i,m in enumerate(keyboard.data.materials) if m and m.name.startswith('keyboard_tex'))
        kp=[keyboard.matrix_world @ keyboard.data.vertices[i].co for poly in keyboard.data.polygons if poly.material_index==mat_idx for i in poly.vertices]
        if kp:
            lo=Vector(tuple(min(v[i] for v in kp) for i in range(3)));hi=Vector(tuple(max(v[i] for v in kp) for i in range(3)))
            layout=json.loads((Path(__file__).resolve().parents[1]/'apps/web/src/components/three/laptopKeyboardLayouts.json').read_text())[path.stem]
            rows=[['ESC']+[str(i) for i in range(1,14)], ['~']+list('1234567890-=')+['BKSP'], ['TAB']+list('QWERTYUIOP[]')+['BSL'], ['CAPS']+list("ASDFGHJKL;'")+['ENTER'], ['SHIFT']+list('ZXCVBNM,./')+['SHIFT'], ['CTRL','FN','WIN','ALT','SPACE','ALT','LEFT','UPDOWN','RIGHT']]
            right=int(1024*.77) if layout['numpad'] else 996; rects=[];rh=392/6
            for r,row in enumerate(rows):
                weights=[2.6 if k=='SPACE' else 1.75 if k in ('BKSP','ENTER','SHIFT','CAPS') else 1.3 if k in ('TAB','CTRL') else 1 for k in row]; x=30
                for wt in weights:
                    w=(right-40)*wt/sum(weights);rects.append((int(x),int(26+r*rh),int(x+w-(3 if layout['zeroLattice'] else 6)),int(26+r*rh+rh-(4 if layout['zeroLattice'] else 7))));x+=w
            if layout['numpad']:
                start=right+18;w=(996-start)/4;h=392/5
                for r,row in enumerate(['xxxx','xxxx','xxx ','xxxx','xx  ']):
                    for c,k in enumerate(row):
                        if k!=' ':rects.append((int(start+c*w),int(26+r*h),int(start+(c+1)*w-6),int(26+(r+1)*h-7)))
            verts=[];faces=[]
            for x0,y0,x1,y1 in rects:
                a=lo.x+(hi.x-lo.x)*x0/1024;b=lo.x+(hi.x-lo.x)*x1/1024;c=hi.y-(hi.y-lo.y)*y0/448;d=hi.y-(hi.y-lo.y)*y1/448
                z=hi.z+.001;n=len(verts);verts.extend([(a,d,z),(b,d,z),(b,c,z),(a,c,z),(a,d,z+.009),(b,d,z+.009),(b,c,z+.009),(a,c,z+.009)])
                faces.extend(tuple(n+i for i in f) for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
            mesh=bpy.data.meshes.new('Physical keys');mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new('Physical keys',mesh);s.collection.objects.link(o);mesh.materials.append(keyboard.data.materials[mat_idx])
            uv=mesh.uv_layers.new()
            for poly in mesh.polygons:
                for j in poly.loop_indices:
                    v=mesh.vertices[mesh.loops[j].vertex_index].co;uv.data[j].uv=((v.x-lo.x)/(hi.x-lo.x),(v.y-lo.y)/(hi.y-lo.y))
            mod=o.modifiers.new('Bevel','BEVEL');mod.width=.002;mod.segments=2
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,mn.z-.006))
    floor=bpy.context.object; mat=bpy.data.materials.new('Studio neutral');mat.diffuse_color=(.19,.205,.23,1);mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.19,.205,.23,1);bs.inputs['Roughness'].default_value=.78
    floor.data.materials.append(mat)
    s.world=bpy.data.worlds.new('Studio');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.52,.58,.68,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.35
    area('Softbox',(-3,-4,6),800,5,center,(.92,.96,1));area('Fill',(4,-2,4),680,4,center,(1,.96,.9));area('Rim',(2,4,5),1000,4,center,(.75,.85,1))
    data=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',data);s.collection.objects.link(cam);s.camera=cam;cam.data.type='ORTHO'
    cam.location=center+Vector((3.9,-6.8,3.7));aim(cam,center)
    # Fit projected bound box instead of using the same fixed scale for every model.
    inv=cam.rotation_euler.to_matrix().inverted();pr=[inv@(p-center) for p in pts]
    dx=max(p.x for p in pr)-min(p.x for p in pr);dy=max(p.y for p in pr)-min(p.y for p in pr)
    cam.data.ortho_scale=max(dx,dy*1.65)*1.14
    s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=False;s.cycles.max_bounces=4;s.render.resolution_x=768;s.render.resolution_y=480;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.filepath=str(out/(path.stem+'.png'));s.view_settings.view_transform='AgX'
    bpy.ops.render.render(write_still=True)
for p in paths:
    try: render(p)
    except Exception as e: print('FAILED',p,e);raise
