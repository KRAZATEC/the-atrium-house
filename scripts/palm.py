"""Run from project root with Blender --background --factory-startup --python scripts/palm.py"""
import bpy, math, random, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
rng=random.Random(17)
verts,faces,slots=[],[],[]
def strip(rows,slot):
    start=len(verts)
    for i,row in enumerate(rows):
        verts.extend(row)
        if i:
            j=start+len(row)*i
            for k in range(len(row)-1):
                faces.append((j+k-len(row),j+k+1-len(row),j+k+1,j+k))
                slots.append(slot)
def ring(i):
    return [(.22*(i/32)**2+math.cos(a)*(.14-i*.0015),math.sin(a)*(.14-i*.0015),i*.14) for a in [j*math.pi/5 for j in range(11)]]
for i in range(32): strip([ring(i),ring(i+1)],i%2)
for i in range(22):
    a=i*2.4
    d=Vector((math.cos(a),math.sin(a),0))
    w=Vector((-d.y,d.x,0))
    up=Vector((0,0,1))
    def spine(t):
        return Vector((.22,0,4.46))+d*t*(2.48-i*.065)+up*((2.2+i*.075)*t-3.15*t*t)
    strip([[spine(j/14)+w*k*.022 for k in (-1,1)] for j in range(15)],3)
    for side in (-1,1):
        for j in range(17):
            t=.09+j*.05
            tip=spine(t+.14)+side*w*(.08+.42*math.sin(t*3))*rng.uniform(.8,1.1)-up*rng.uniform(.13,.44)
            strip([[spine(t+u)* (1-v)+tip*v+up*math.sin(v*math.pi)*.09 for u in (0,.045)] for v in (0,.5,1)],rng.choice([2,3,4]) if i>6 else 2)
mesh=bpy.data.meshes.new('Areca')
mesh.from_pydata(verts,[],faces)
obj=bpy.data.objects.new('Areca',mesh)
bpy.context.collection.objects.link(obj)
for i,c in enumerate([(.22,.13,.07),(.31,.21,.12),(.035,.105,.021),(.106,.226,.041),(.23,.36,.065)]):
    m=bpy.data.materials.new('palm_'+str(i))
    m.diffuse_color=(*c,1)
    mesh.materials.append(m)
for p,s in zip(mesh.polygons,slots): p.material_index=s
print('Bounds',list(obj.dimensions))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/assets/areca.glb'),export_format='GLB')
