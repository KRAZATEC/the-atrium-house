import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {Batch} from './mesh'
import {mat} from '../assets/materials'
import {screen} from '../assets/screen'
import {box} from '../navigation/capsule'
import {doors} from '../interactions/doors'
import type {Project} from '../state/project'
import {planting} from './site'
const V=T.Vector3
export function furnish(root:T.Group,solids:T.Box3[]){
 const b=new Batch(),actions=doors(root,solids),tv=screen()
 const block=(x:number,z:number,w:number,d:number,y=1)=>{const v=box(x,z,w,d,y);solids.push(v);return v}
 const cloth=new T.MeshStandardMaterial({roughness:1})
 function soft(x:number,y:number,z:number,w:number,h:number,d:number,m=cloth,tilt=0){
 const a=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,.085),m)
 a.position.set(x,y,z);a.rotation.x=tilt;a.castShadow=a.receiveShadow=true;root.add(a)
 }
 function light(x:number,z:number,power:number){
 const a=new T.PointLight(0xffbf80,power,8);a.position.set(x,2.44,z);root.add(a);return a
 }
 function slats(x:number,z:number,n:number,along=true){
 for(let i=0;i<n;i++)b.box('teak',x+(along?i*.104:0),1.52,z+(along?0:i*.104),along?.06:.11,3.03,along?.11:.06)
 }
 function hanging(x:number,z:number,y:number,r:number){
 b.pole('bronze',x,z,y,.012,3.05-y)
 b.pole('gold',x,z,y-.05,r,.105)
 b.pole('glow',x,z,y-.064,r*.91,.015)
 }
 // Foyer and gallery
 for(const x of [12.05,22.21]){
 slats(x,18.42,40,false)
 b.box('glow',x,2.92,20.48,.14,.025,4.2)
 block(x,20.46,.22,4.3,3)
 }
 b.box('teak',13.12,.23,20.52,.8,.35,2.56);soft(13.12,.49,20.52,.84,.2,2.6,mat.wall)
 block(13.12,20.52,.85,2.62,.62)
 for(const x of [13.8,20.32]){
 b.pole('stone',x,19.12,0,.39,.62);planting(b,x,.63,19.12,1.5);block(x,19.12,.8,.8)
 }
 for(const x of [14.5,19.5])for(const z of [19,21.8])hanging(x,z,2.95,.11)
 for(const z of [5.12,17.87]){
 b.box('gold',18.5,2.91,z,13.26,.12,.2)
 b.box('glow',18.5,2.84,z,13.26,.026,.135)
 }
 for(const x of [12.16,24.84]){
 b.box('gold',x,2.91,11.5,.2,.12,12.7)
 b.box('glow',x,2.84,11.5,.135,.026,12.7)
 }
 light(17,20,16)
 // Living room
 b.box('teak',6,1.5,1.76,6.82,3,.22);slats(2.64,1.92,66)
 b.box('stone',6,1.54,2,3.8,2.94,.15)
 b.box('bronze',6,1.51,2.12,3,1.72,.105)
 const display=new T.Mesh(new T.PlaneGeometry(2.91,1.637),tv.material)
 display.position.set(6,1.51,2.18);root.add(display)
 b.box('teak',6,.28,2.26,5.8,.4,.65);b.box('glow',6,.09,2.54,5.6,.02,.025)
 const consoleBlock=block(6,2.12,6.94,1,3)
 actions.push({id:'lounge.screen',kind:'media',anchor:new V(6,1.5,2.2),range:5.1,labels:['Play sunset film','Stop film'],render:tv.set,blockers:[consoleBlock]})
 b.box('trim',6,.023,5.47,6.4,.025,4.9)
 for(let i=0;i<5;i++)b.box('stone',6,.038,5.47,6.18-i*.099,.004,4.68-i*.099)
 b.box('teak',6,.14,6.72,4.5,.19,1.1)
 const couch=block(6,6.71,4.7,1.28,.98)
 for(let i=-1;i<=1;i++){
 soft(6+1.38*i,.395,6.58,1.37,.34,1.07)
 soft(6+1.38*i,.73,7.08,1.365,.81,.27,cloth,.15)
 }
 for(const k of [-1,1]){
 soft(6+k*2.22,.55,6.66,.3,.66,1.25)
 soft(6+k*1.71,.83,6.71,.6,.62,.21,mat.teak,.3)
 }
 soft(4.62,.39,5.48,1.37,.36,1.15);block(4.62,5.48,1.37,1.15,.58)
 actions.push({id:'lounge.sofa',kind:'seat',anchor:new V(6.68,.69,6.38),seat:new V(6.48,1.23,6.57),face:0,labels:['Sit on sofa','Stand up'],blockers:[couch],render:()=>{}})
 b.pole('teak',6.5,4.45,.04,.58,.31);b.pole('stone',6.5,4.45,.35,.83,.08);block(6.5,4.45,1.66,1.66,.43)
 b.pole('gold',6.45,4.5,.43,.17,.14);planting(b,6.45,.57,4.5,.33)
 const lamp=light(9,6.58,0);lamp.position.y=1.65
 b.pole('bronze',9,6.58,0,.22,.07);b.pole('gold',9,6.58,.07,.023,1.55)
 const shade=mat.wall.clone()
 const fabric=new T.Mesh(new T.CylinderGeometry(.25,.38,.54,40),shade)
 fabric.position.set(9,1.56,6.58);root.add(fabric)
 const pole=block(9,6.58,.55,.55,1.84)
 actions.push({id:'lounge.light',kind:'light',anchor:new V(9,1.53,6.58),labels:['Switch lamp on','Switch lamp off'],blockers:[pole],render:t=>{lamp.intensity=36*t;shade.emissive.setHex(0xffb85f).multiplyScalar(t*1.7)}})
 light(6,4.65,24)
 for(const x of [5,6,7])hanging(x,4.55,x===6?2.37:2.58,.37)
 // Kitchen island and cabinet run
 const ix=30.68
 b.box('teak',ix,.48,4.65,4.35,.92,1.29)
 b.box('stone',ix,.97,4.65,4.57,.12,1.54)
 for(const x of [ix-2.235,ix+2.235])b.box('stone',x,.48,4.65,.1,.94,1.54)
 b.box('bronze',ix-.9,1.035,4.6,1.3,.018,.75)
 for(const x of [ix-1.23,ix-.57])for(const z of [4.44,4.76])b.add('trim',new T.TorusGeometry(.124,.006,5,28).rotateX(Math.PI/2).translate(x,1.05,z))
 b.pole('stone',ix+1.46,4.71,1.03,.2,.33);planting(b,ix+1.46,1.36,4.71,.72)
 block(ix,4.65,4.58,1.56,1.04)
 for(let i=-1;i<=1;i++){
 const x=ix+i*1.19
 hanging(x,4.65,2.1,.29)
 b.pole('bronze',x,5.95,0,.19,.07);b.pole('gold',x,5.95,.07,.04,.64);b.pole('teak',x,5.95,.71,.31,.1);block(x,5.95,.61,.61,.81)
 }
 light(ix,4.65,34)
 for(let i=0;i<7;i++){
 const x=26.82+.85*i
 b.box('oak',x,.48,1.22,.836,.93,.88)
 b.box('teak',x,2.36,1.04,.837,1.34,.6)
 b.box('gold',x,.83,1.674,.31,.024,.036)
 }
 b.box('stone',29.38,.96,1.22,6,.09,.94)
 b.box('stone',29.38,1.31,.83,6,.75,.11)
 b.box('glow',29.38,1.69,1.32,5.92,.022,.03)
 block(29.38,1.22,6,.95,3)
 const fx=33.14,fz=1.67
 const cavity=block(fx,1.19,1.4,1,2.42)
 b.box('wall',fx,1.21,.75,1.4,2.4,.08)
 for(const x of [fx-.66,fx+.66])b.box('bronze',x,1.21,1.21,.09,2.41,.93)
 for(const y of [.08,.55,1.03,1.5,1.95,2.37])b.box('wall',fx,y,1.2,1.35,.055,.91)
 for(const y of [.58,1.06,1.53])for(let i=0;i<4;i++)b.pole(i%2?'deep':'gold',fx-.45+i*.3,1.39,y,.079,.27)
 b.box('glow',fx,2.28,1.24,1.14,.035,.08)
 const hinge=new T.Group();hinge.position.set(fx+.7,0,fz);root.add(hinge)
 const panel=new T.Mesh(new RoundedBoxGeometry(1.4,2.38,.115,2,.035),mat.bronze)
 panel.position.set(-.7,1.21,0);hinge.add(panel)
 const handle=new T.Mesh(new T.BoxGeometry(.04,1.24,.078),mat.gold)
 handle.position.set(-1.27,1.27,.088);hinge.add(handle)
 const blade=new T.Box3();solids.push(blade)
 actions.push({id:'kitchen.fridge',kind:'appliance',anchor:new V(fx,1.25,fz+.13),range:2.8,labels:['Open refrigerator','Close refrigerator'],swept:box(fx,fz+.68,1.67,1.67),blockers:[cavity,blade],render:t=>{hinge.rotation.y=t*Math.PI/2;blade.setFromObject(hinge,true)}})
 root.add(b.finish('Interior'))
 return {actions,tv,finish:(name:Project['finish'])=>cloth.color.setHex({Linen:0xe3d2b8,Lagoon:0x266662,Clay:0xb45334}[name])}
}
