import * as T from 'three'
import {Batch} from './mesh'
import {mat,type Finish} from '../assets/materials'
import {type Piece} from './catalogue'
import {H} from './structure'
import {s} from './plan'
export type Update=(value:number)=>void
const noop:Update=()=>{}
export function fixture(p:Piece,b:Batch,root:T.Group):Update{
 const {x,y,z,w,d,h,model,angle,verb}=p
 const world=(a:number,c:number,e:number)=>new T.Vector3(a,c,e).applyAxisAngle(new T.Vector3(0,1,0),angle).add(new T.Vector3(x,y,z))
 function block(k:Finish,a:number,c:number,e:number,u:number,v:number,l:number){
 const pt=world(a,c,e);b.box(k,pt.x,pt.y,pt.z,u,v,l,angle)
 }
 function moving(k:Finish,a:number,c:number,e:number,u:number,v:number,l:number){
 const m=new T.Mesh(new T.BoxGeometry(u,v,l),mat[k]);m.position.copy(world(a,c,e));m.rotation.y=angle;root.add(m);return m
 }
 function top(k:Finish,c:number,v:number){block(k,0,c,0,w,v,d)}
 switch(model){
 case 'barrel':
 b.pole('teak',x,z,0,.448,1)
 for(const t of [.12,.5,.88])b.pole('bronze',x,z,t,.456,.064)
 break
 case 'robot':case 'jukebox':
 top('bronze',h/2,h)
 block('gold',0,h*.67,d/2,w*.91,h*.47,.045)
 block('glass',0,h*.67,d/2+.04,w*.83,h*.4,.05)
 for(let i=-3;i<=3;i++)block('trim',i*w*.11,.21,d/2,.022,.3,.04)
 for(const i of [-1,1])block('glow',i*w*.22,h*.7,d/2+.072,.072,.058,.022)
 break
 case 'monitor':case 'vanity':
 top('teak',.39,.78);top('stone',.79,.06)
 block('bronze',0,1.22,-.21,.1,.9,.08)
 block('bronze',0,1.4,-.18,w,.6,.1)
 if(model==='vanity'){block('deck',0,1.4,-.115,w-.12,.52,.05);top('glow',1.94,.044)}
 else{
 block('trim',0,.84,.16,.7,.036,.23)
 block('gold',.72,1,.16,.04,.37,.04);block('bronze',.72,1.21,.16,.1,.21,.11)
 const m=moving('deck',0,1.4,-.11,1.91,.54,.04)
 for(let i=-6;i<=6;i++)block('glow',i*.13,1.4,-.124,.065,.13+.27*Math.cos(i*1.6)**2,.01)
 return t=>{m.material=t>.4?mat.deck:mat.bronze}
 }
 break
 case 'printer':{
 top('teak',.4,.8);top('bronze',1.6,.08)
 for(const a of [-.73,.73])block('gold',a,1.2,0,.062,.8,.77)
 const m=moving('leaf',0,.8,0,.48,.62,.5)
 return t=>{m.scale.y=Math.max(.001,t);m.position.y=y+.8+.31*t}
 }
 case 'post':top('bronze',.56,1.12);top('gold',1.12,.07);top('glow',1.17,.032)
 block('deck',0,.92,.21,.29,.23,.025);break
 case 'firebox':{
 top('stone',.65,1.3);block('bronze',0,.61,.2,2.41,.85,.1)
 const flames=Array.from({length:21},(_,i)=>moving('glow',(i-10)*.105,.29,.28,.095,.16+.32*Math.sin(i*4)**2,.025))
 return t=>flames.forEach((f,i)=>{f.visible=t>0;f.scale.y=t*(.9+.23*Math.sin(i+performance.now()/125));f.position.y=.23+f.geometry.parameters.height*f.scale.y/2})
 }
 case 'ladder':
 for(const a of [-.25,.25])block('gold',a,1.15,0,.05,2.3,.06)
 for(let i=0;i<8;i++)block('teak',0,.14+i*.28,0,.51,.042,.12)
 break
 case 'tub':{
 top('stone',.09,.18)
 for(const a of [-1,1]){block('stone',a*1.08,.38,0,.14,.68,d);block('stone',0,.38,a*.6,w,.68,.13)}
 const m=moving('water',0,.22,0,2.04,.06,1.11)
 return t=>{m.visible=t>.01;m.position.y=.21+t*.42}
 }
 case 'stall':case 'wc':{
 top('stone',.17,.34);block('stone',0,.57,-d*.39,w,.52,.14)
 if(model==='wc'){top('wall',.39,.08);break}
 for(const a of [-.78,.78])block('glass',a,1.23,0,.034,2.28,d)
 top('bronze',2.36,.04);block('gold',0,2.31,0,.45,.08,.45)
 const m=moving('deck',0,1.34,0,.39,1.9,.32)
 return t=>{m.visible=t>.01;m.scale.x=t}
 }
 case 'espresso':{
 top('bronze',.08,.16);top('gold',.48,.18);block('bronze',0,.31,-.19,w,.39,.12)
 block('wall',0,.21,.08,.17,.12,.17)
 const m=moving('teak',0,.33,.08,.023,.14,.023)
 const fill=moving('teak',0,.272,.08,.14,.012,.14)
 return t=>{m.visible=t>0&&t<1;fill.visible=t>.5}
 }
 case 'planter':{
 top('stone',.265,.53);top('soil',.54,.03)
 for(let j=0;j<11;j++)b.add(j%2?'leaf':'deep',new T.SphereGeometry(.12,7,6).scale(.68,2.8,.48).rotateZ(.9).rotateY(j*2.4).translate(x+Math.cos(j)*.18,.78,z+Math.sin(j)*.18))
 if(verb){const m=moving('water',0,.57,0,.79,.025,.8);return t=>{m.visible=t>.5}}
 break}
 case 'shade':{
 top('teak',2.65,.09)
 const m=moving('trim',0,1.33,0,w,2.6,.04)
 return t=>{m.scale.y=.02+.98*t;m.position.y=2.65-m.scale.y*1.3}
 }
 case 'canvas':case 'chart':
 for(const a of [-.51,.51])block('teak',a,.99,0,.072,1.98,.08)
 block('gold',0,1.3,0,w,1.4,.1)
 block(model==='chart'?'bronze':'wall',0,1.3,.055,w-.08,1.32,.03)
 if(model==='chart')for(let j=0;j<65;j++)block('glow',Math.cos(j*17)*.82,1.3+.55*Math.sin(j*5),.077,.017,.017,.01)
 else{
 const art=Array.from({length:24},(_,i)=>moving(i<12?'leaf':'deep',(i%12-5.5)*.123,.75,.08+(i>11?.02:0),.124,.3+.26*Math.sin(i*.6)**2+(i<12?.41:0),.02))
 return t=>art.forEach((m,i)=>{m.visible=i<t*24;m.position.y=.68+m.geometry.parameters.height/2})
 }
 break
 case 'screen':top('bronze',1.42,2.78);break
 }
 if(verb==='open'){
 const panels=[-1,1].map(a=>moving('teak',a*.4,1.19,.26,.79,2.32,.045))
 return t=>panels.forEach((m,i)=>m.position.copy(world((i?1:-1)*(.4-.39*t),1.19,.26+i*.05)))
 }
 if(verb==='drawer'){const m=moving('teak',0,.28,0,.52,.14,.46);return t=>m.position.z=z+t*.28}
 if(verb==='lamp'){
 const pendant=model==='table'
 if(pendant){b.pole('gold',x,z,2.23,.017,.81);b.pole('bronze',x,z,2.21,.51,.14)}
 else b.pole('gold',x,z,.52,.046,.53)
 const m=moving('glow',0,pendant?2.2:1.03,0,pendant?1:.37,pendant?.07:.32,pendant?.6:.37)
 return t=>{m.material=t>.4?mat.glow:mat.trim}
 }
 return noop
}
export function extras(b:Batch[]){
 const [l,g,u]=b
 for(let j=0;j<3;j++){
 for(const x of [3.84,8.16])l.box('bronze',x,.012+j*.065,4.58+j*2.34,2.48,.024+j*.13,1.13)
 }
 l.box('bronze',6.1,2.995,5.96,11.18,.07,10.94)
 for(let i=1;i<221;i++)l.box('glow',.7+(i*17.293)%10.74,2.952,.71+(i*i*7.57)%10.45,.029,.019,.029)
 for(const x of [.62,11.54])for(let i=0;i<22;i++){
 const z=.91+i*.476
 if(x>10&&z>5.5&&z<7.68)continue
 l.box('bronze',x,1.5,z,.16,2.96,.45)
 if(i%5===1)l.box('glow',x,1.6,z,.23,1.05,.045)
 }
 for(let j=0;j<7;j++){l.pole('glass',29.8+j*.39,2.91,1.05,.066,.22);l.box('gold',2+j*.27,1.56,11.81,.046,.33+j*.04,.06)}
 l.add('stone',new T.TorusGeometry(1.14,.15,9,32,Math.PI).translate(31,1.55,14.92))
 for(const x of [29.86,32.14])l.pole('stone',x,14.92,0,.15,1.56)
 g.box('teak',14.55,.025,3.61,2.06,.03,.76)
 g.box('bronze',27.5,1.016,1.25,.97,.02,.56);g.pole('gold',27.48,.99,1,.027,.33)
 g.box('gold',27.48,1.33,1.15,.056,.056,.35)
 for(let i=0;i<13;i++)u.box('bronze',16+i*.41,1.54,.61,.35,2.95,.14)
 for(let j=0;j<6;j++)u.box(j%2?'teak':'oak',4.15+j*.34,1.1,12.02,.31,1.93,.33)
}
export function dome(root:T.Group){
 const halves=[0,1].map(i=>{
 const m=new T.Mesh(new T.SphereGeometry(s.roofDome.radiusM,36,18,i*Math.PI,Math.PI,0,Math.PI/2),mat.bronze)
 root.add(m);return m
 })
 const [x,z]=s.roofDome.centerM
 return (t:number)=>halves.forEach((m,i)=>m.position.set(x,H,z+(i?-1:1)*t*1.64))
}
