"""Original Atrium furniture. Run Blender in background from repository root."""
import bpy, bmesh, pathlib, math, hashlib, json
from mathutils import Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system='METRIC'
out=pathlib.Path.cwd()/'public/assets'
palette=dict(w='77432a',o='b37a49',b='30262a',g='dea35d',l='eee2c9',s='748981',t='235955',r='994532',a='9bd8d1',d='141c26',f='455935',n='475775')
mat=bpy.data.materials.new('Atelier')
mat.use_nodes=True
p=mat.node_tree.nodes.get('Principled BSDF')
c=mat.node_tree.nodes.new('ShaderNodeVertexColor')
c.layer_name='Tint'
mat.node_tree.links.new(c.outputs[0],p.inputs['Base Color'])
p.inputs['Roughness'].default_value=.62
assets=[]
def begin(key):
    global bm,layer,name
    name=key
    bm=bmesh.new()
    layer=bm.loops.layers.color.new('Tint')
def part(k,x,y,z,w,h,d,r=.015,axis=None,tilt=0):
    tmp=bmesh.new()
    if axis:
        bmesh.ops.create_cone(tmp,cap_ends=True,segments=18,radius1=.5,radius2=.5,depth=1)
        if axis!='Y': tmp.transform(Matrix.Rotation(math.pi/2,4,'X' if axis=='Z' else 'Y'))
    else: bmesh.ops.create_cube(tmp,size=1)
    tmp.transform(Matrix.Diagonal((w,d,h,1)))
    if r: bmesh.ops.bevel(tmp,geom=list(tmp.edges),offset=min(r,min(w,h,d)*.38),segments=2,affect='EDGES')
    tmp.transform(Matrix.Translation((x,-z,y)) @ Matrix.Rotation(tilt,4,'X'))
    vs={v:bm.verts.new(v.co) for v in tmp.verts}
    col=[(a/255)**2.2 for a in bytes.fromhex(palette[k])]+[1]
    for f in tmp.faces:
        face=bm.faces.new([vs[v] for v in f.verts])
        for loop in face.loops: loop[layer]=col
    tmp.free()
def finish():
    mesh=bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    w,d,h=obj.dimensions
    assets.append(dict(id=name,category='interior',filename='atelier.glb',source='scripts/atelier.py',author='Atrium House project',license='Original project asset',attribution='None required',boundsXYZm=[round(v,4) for v in (w,h,d)],collision=['footprint AABB'],lods=['bevel','proxy 25m'],materials={'Atelier':'Tint vertex colours'},visibilityBudget=64,fallback='silhouette/'+name,anchors=dict(APPROACH=[0,0,round(d/2+.75,3)],USE=[0,min(round(h,3),1.2),round(d/2,3)],SEAT=[0,1.16,0],CAMERA=[0,1.62,1.4],COVER=[0,0,round(-d/2,3)],HINGE=[round(-w/2,3),0,round(d/2,3)])))
def legs(w,d,h):
    for a in (-1,1):
        for b in (-1,1):
            part('b',a*w,h/2,b*d,.056,h,.056)
            part('g',a*w,.04,b*d,.06,.08,.06)
for key,w,k in [('recliner',.94,'r'),('armchair',.88,'l'),('settee',2,'t'),('chair',.51,'s'),('bench',1.85,'o')]:
    begin(key)
    legs(w*.41,.27,.37)
    part('w',0,.33,0,w,.13,.72)
    part(k,0,.455,.04,w,.17,.72,.08)
    if key!='bench':
        part(k,0,.75,-.32,w,.69,.21,.09,tilt=.13)
        if key!='chair':
            for i in [-1,1]: part(k,i*(w/2-.08),.54,0,.16,.46,.81,.07)
            part(k,0,1,-.225,w-.29,.23,.16,.07)
            if key=='recliner': part('b',.39,.777,.21,.1,.01,.1,0,'Y')
            for i in range(-2,3): part('g',w*i*.12,.79,-.206,.022,.022,.022)
    finish()
for key,w,h,d in [('table',3.2,.78,1.15),('desk',2,.78,.8),('nightstand',.62,.52,.56),('bar',4,1.04,.85),('tea',.87,.48,.75)]:
    begin(key)
    legs(w*.42,d*.38,h)
    part('w',0,h-.12,0,w-.06,.16,d-.06)
    part('l' if key in ['bar','tea'] else 'o',0,h-.035,0,w,.07,d,.022)
    if key=='bar':
        part('t',0,.48,0,w-.1,.94,d-.14)
        for i in range(-15,16):part('g',i*.12,.5,.36,.021,.86,.03,0)
    finish()
for key in ['books','bottles','storage','linen','records']:
    begin(key)
    part('b',0,1.18,-.19,1.64,2.36,.07)
    for x in [-.79,.79]: part('w',x,1.18,0,.06,2.36,.48)
    for i in range(6):part('o',0,.04+i*.455,0,1.61,.063,.49)
    for j in range(5):
        y=j*.455+.075
        for i in range(8 if key=='bottles' else 14 if key in ['records','books'] else 3):
            if key=='bottles':
                x=(i-3.5)*.185
                part('f',x,y+.13,0,.114,.25,.114,0,'Y')
                part('g',x,y+.298,0,.05,.094,.05,0,'Y')
                part('l',x,y+.14,.057,.076,.085,.008,0)
            elif key in ['records','books']:
                h=.32 if key=='records' else .25+((i*7+j)%5)*.024
                x=(i-6.5)*.105
                part('wntrol'[(j+i*5+i//3)%6],x,y+h/2,.03,.096,h,.29,0)
                part('g',x,y+h*.69,.18,.084,.009,.01,0)
            else:
                part('l' if key=='linen' else 's',(i-1)*.49,y+.145,.026,.45,.28,.36,.046)
                part('g',(i-1)*.49,y+.15,.21,.14,.04,.02)
    finish()
begin('bed')
part('w',0,.23,0,2.14,.4,2.22,.055)
part('t',0,.64,-1.08,2.24,1.28,.16,.065)
part('l',0,.53,0,2.12,.32,2.15,.14)
part('s',0,.705,.47,2.16,.09,1.24,.04)
part('r',0,.759,.765,2.18,.04,.39)
for x in [-.51,.51]: part('l',x,.795,-.65,.93,.22,.52,.11,tilt=.16)
finish()
begin('scope')
for x in [-.32,.32]:part('g',x,.56,0,.065,1.12,.067)
part('b',0,.06,0,.93,.12,.93,.02,'Y')
part('b',0,1.14,0,.76,.22,.22,.01,'X')
for t,d,w,k in [(0,1.17,.31,'l'),(.63,.15,.18,'b'),(-.59,.14,.36,'g'),(-.669,.02,.31,'a')]:
    part(k,0,1.42-t*.707,t*.707,w,w,d,.01,'Z',.7854)
finish()
begin('ev')
part('t',0,.63,0,4.36,.78,1.86,.29)
part('d',-.17,1.07,0,2.59,.87,1.72,.36)
part('t',-.17,1.48,0,2.06,.1,1.5,.045)
for a in [-1,1]:
    for b in [-1,1]:
        part('b',a*1.35,.37,b*.89,.74,.74,.26,.05,'Z')
        part('s',a*1.35,.37,b*1.026,.46,.46,.04,.01,'Z')
        part('l' if a>0 else 'r',a*2.17,.7,b*.52,.04,.14,.43)
finish()
begin('piano')
part('d',0,.62,-.12,1.64,1.24,.45)
part('b',0,.76,.16,1.65,.14,.45)
for i in range(36):
    x=(i-17.5)*.043
    part('l',x,.86,.21,.041,.064,.29,.003)
    if i%7 not in [2,6]:part('d',x+.021,.91,.145,.025,.05,.18,.003)
part('g',0,1.05,.115,.53,.026,.015)
finish()
begin('stool')
part('b',0,.04,0,.48,.08,.48,.01,'Y')
part('g',0,.38,0,.078,.72,.078,.01,'Y')
part('t',0,.75,0,.52,.14,.52,.05,'Y')
finish()
bpy.ops.export_scene.gltf(filepath=str(out/'atelier.glb'),export_format='GLB',export_yup=True,export_animations=False,export_vertex_color='MATERIAL')
sha=hashlib.sha256((out/'atelier.glb').read_bytes()).hexdigest()
for a in assets:a['sha256']=sha
file=out/'manifest.json'
palm=json.loads(file.read_text(encoding='utf-8-sig'))[0]
file.write_text(json.dumps([palm]+assets,indent=2)+'\n')
print(len(assets),sha)
