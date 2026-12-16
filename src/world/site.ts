import * as T from 'three'
import {Batch,extrude} from './mesh'
import {basin} from './building'
import {plan,s,W,D,mid,type Rect} from './plan'
type Plant=[number,number,number,number]
export function planting(b:Batch,x:number,y:number,z:number,size:number){
 for(let i=0;i<13;i++){
 const a=i*2.4,r=size*(i%4)*.12
 b.add(i%3===0?'lime':i%2?'deep':'leaf',new T.IcosahedronGeometry(1,0).scale(size*.126,size*(.45+i%5*.045),size*.065).rotateX(.3+i*.075).rotateY(a).translate(x+r*Math.sin(a),y+size*.32,z+r*Math.cos(a)))
 }
}
export function site(){
 const b=new Batch(),plants:Plant[]=[],{boundsM:[x,z,w,d],zonesM:q}=plan.site
 const loop=([a,c,u,v]:Rect)=>[new T.Vector2(a,-c),new T.Vector2(a+u,-c),new T.Vector2(a+u,-c-v),new T.Vector2(a,-c-v)]
 const shape=new T.Shape(loop([x,z,w,d]))
 shape.holes.push(new T.Path(loop([0,0,W,D]).reverse()))
 b.add('grass',extrude(shape,-.12,.27));b.add('soil',extrude(shape,-.39,.68))
 b.pad('road',q.road,-.06,1.01)
 b.pad('road',q.driveway,0,.15)
 b.pad('stone',q.westGardenWalk,-.035,.12)
 b.pad('paving',q.courtyard,-.03,.12)
 const [u,v,a,c]=q.pedestrianPath
 for(let i=0;i<7;i++)b.pad('stone',[u,v+i*c/7,a,c/7-.042],-.012,.14)
 b.pad('paving',[u+a,27.65,W-u-a,1.17],-.05,.1)
 basin(b,q.reflectionPool,-.02)
 let seed=835
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function border(X:number,Z:number,n:number,dx:number,dz:number){
 for(let i=0;i<n;i++){
 const px=X+dx*i,pz=Z+dz*i
 planting(b,px,-.12,pz,.66+rand()*.86)
 if(i%7===1)plants.push([px,-.13,pz,.86+rand()*.56])
 if(i%3===0)b.add('deep',new T.DodecahedronGeometry(.46+rand()*.53,1).scale(1.1,.87,1).translate(px,.2,pz))
 }
 }
 border(-3,-3,54,.8,0);border(-.68,0,29,0,.8);border(39.8,0,19,0,.8)
 border(-3,25,6,.74,0);border(13.4,24,5,0,.8);border(20.26,24,4,0,.8);border(35.65,23.8,5,0,.82)
 for(const [X,Z] of [[-.8,27.4],[8,27.9],[29,26.9],[36,27]])plants.push([X,-.12,Z,.78])
 for(const X of [u-.16,u+a+.16])for(const Z of [24,26,28]){
 b.box('bronze',X,.16,Z,.15,.55,.15);b.box('glow',X,.46,Z,.148,.13,.148)
 }
 const [X,Z]=mid(q.driveway)
 for(const sign of [-1,1])b.box('trim',X+sign*1.38,.008,Z+.83,.052,.012,10.4)
 return {group:b.finish('Site'),plants}
}
export function garden(roof:boolean){
 const b=new Batch(),plants:Plant[]=[]
 if(roof){
 for(const [x,z,w,d] of [[1,1,1.5,20],[3,1,7,1.5],[34.3,1,1.6,12],[26,1,8,1.5],[4,20,6,1.5]]){
 b.pad('stone',[x,z,w,d],.42,.415);b.pad('soil',[x+.1,z+.1,w-.2,d-.2],.44,.03)
 for(let i=.75;i<Math.max(w,d);i+=.83){
 const X=x+(w>d?i:.75),Z=z+(w>d?.75:i)
 planting(b,X,.45,Z,1.25)
 if(i===.75||Math.abs(i-9)<.2)plants.push([X,.45,Z,.48])
 }
 }
 }else{
 const [x,z]=mid(s.groundPondRectM)
 plants.push([x,.24,z,.46])
 for(let i=0;i<10;i++)planting(b,x+.5*Math.sin(i*2.4),.2,z+.5*Math.cos(i*2.4),.68)
 for(const X of [12.7,24.2])for(const Z of [5.8,17.2]){
 b.pole('trim',X,Z,0,.38,.59);planting(b,X,.6,Z,1.45)
 }
 }
 return {group:b.finish('Garden'),plants}
}
export async function populate(groups:{group:T.Group,plants:Plant[]}[]){
 try{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
 const {scene}=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'assets/areca.glb')
 scene.updateMatrixWorld()
 scene.traverse(o=>{
 if(!(o instanceof T.Mesh))return
 o.material.side=T.DoubleSide
 for(const {group,plants} of groups){
 const mesh=new T.InstancedMesh(o.geometry,o.material,plants.length)
 plants.forEach(([x,y,z,k],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(i*2.4).scale(new T.Vector3(k,k,k)).setPosition(x,y,z).multiply(o.matrixWorld)))
 mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
 }
 })
 return 'areca'
 }catch{
 for(const {group,plants} of groups){const b=new Batch();for(const [x,y,z,k] of plants)planting(b,x,y,z,k*2.7);group.add(b.finish('Fallback'))}
 return 'shrubs'
 }
}
