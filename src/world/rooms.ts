import * as T from 'three'
import {pieces,custom,verbs,type Piece,type Verb} from './catalogue'
import {assets,batch} from '../assets/atelier'
import {screen} from '../assets/screen'
import {mat} from '../assets/materials'
import {height} from './structure'
import {s,mid} from './plan'
import {Batch} from './mesh'
import {fixture,extras,dome} from './decor'
import {box} from '../navigation/capsule'
import type {Store} from '../state/project'
import type {Action} from '../interactions/actions'
import {Soundscape} from '../assets/sound'
import {level} from '../navigation/links'
const V=T.Vector3
const info:Partial<Record<Verb,string>>={
 logs:'Vault journal   /   06:40   Battery check passed   ·   08:12   Gallery access granted',
 drawer:'Brass key tag   /   The western shelves lead down to the workshop.',
 guide:'Dock guide   /   Start the printer on the north bench. The robot stays docked during printing.',
 panel:'Service panel   /   Passenger lift    1 Lower    2 Ground    3 Upper    ·    E to call',
 wine:'Estate reserve   /   Syrah 2019   ·   Black plum, cedar and clove',
 read:'Island notes   /   Look for the movable shelf in the southwest corner. Approach from the north.',
 sky:'Sky chart   /   The bright point above the dome is Vega. Open the shutter before observing.',
 coffee:'Espresso ready',print:'Print complete',style:'Outfit   /   Terracotta linen · press V to see',plant:'Soil watered',paint:'Study   /   Canopy in jade'
}
export function permitted(verb:Verb,on:(v:Verb)=>boolean){
 if(verb==='vehicle'&&on('carDoor'))return 'Close the car door before operating the lift'
 if(verb==='carDoor'&&on('vehicle'))return 'Bring the car down before opening its door'
 if(verb==='zoom'&&!on('dome'))return 'Open the dome at the brass pedestal first'
 return ''
}
export function actionFor(p:Piece,render:(t:number)=>void):Action{
 const v=p.verb!,seat=v==='sit'||v==='sleep'
 return {id:p.id,kind:seat?'seat':'appliance',labels:[...verbs[v]],anchor:p.anchor,blockers:[p.solid],
 seat:seat?new V(p.x,p.solid.min.y+(v==='sleep'?1.04:p.model==='stool'?1.49:1.19),p.z):undefined,
 face:p.angle+Math.PI,duration:v==='print'?4:v==='vehicle'?3:v==='coffee'||v==='dome'?1.6:.56,render}
}
export function rooms(roots:T.Group[],solids:T.Box3[],store:Store,draw:()=>void,note:(s:string)=>void,lights:()=>void){
 const flags=store.state.flags,sound=new Soundscape(store),film=screen(),actions:Action[]=[]
 const byId=new Map(pieces.map(p=>[p.id,p]))
 const id=(v:Verb)=>pieces.find(p=>p.verb===v)!.id
 const on=(v:Verb)=>!!flags[id(v)]
 const loaded=assets()
 loaded.then(data=>document.body.dataset.kit=String(data.size)).catch(()=>document.body.dataset.kit='fallback')
 const bs=roots.map(()=>new Batch())
 const shutter=dome(roots[3])
 const [carX,carZ]=mid(s.vehicleShaftRectM)
 const lift=new T.Group(),door=new T.Group(),platform=new Batch()
 roots[0].add(lift);lift.add(door)
 const panel=new T.Mesh(new T.BoxGeometry(1.12,.68,.074),mat.teak)
 panel.position.x=-.56;door.position.set(carX+.42,.82,carZ+1.05);door.add(panel)
 platform.box('road',carX,-.067,carZ,5.38,.16,7.06)
 for(const a of [-1,1]){
 platform.box('gold',carX+a*2.47,.022,carZ,.072,.02,6.99)
 bs[0].box('bronze',31,1.09,carZ+a*1.82,.09,2.18,3.62)
 }
 bs[0].box('gold',31,1.17,carZ,.085,.09,7.27)
 bs[0].box('glass',31,.58,carZ,.055,1.12,7.27)
 lift.add(platform.finish('Vehicle platform'))
 batch(lift,[{x:carX,y:.016,z:carZ,angle:0,model:'ev'}],loaded,draw)
 const gate=new T.Mesh(new T.BoxGeometry(.09,2.76,3.6),mat.bronze)
 roots[1].add(gate)
 const mist=new T.Group()
 roots[1].add(mist)
 const haze=new T.MeshBasicMaterial({color:0xfff8ec,transparent:true,opacity:.115,depthWrite:false})
 for(let j=0;j<9;j++){const puff=new T.Mesh(new T.SphereGeometry(.29,8,6),haze);puff.position.set(13.2+j*.21,1,1.35+.27*Math.sin(j));mist.add(puff)}
 const stars=new T.BufferGeometry(),pts=[]
 for(let j=0;j<1900;j++)pts.push(33+42*Math.sin(j*5),26+24*Math.sin(j*1.19),19+42*Math.cos(j*14.01))
 stars.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 const sky=new T.Points(stars,new T.PointsMaterial({color:0xffffff,size:.079}))
 roots[3].add(sky)
 const lens=new T.Mesh(new T.SphereGeometry(.52,16,8),new T.MeshBasicMaterial({color:0xfff3cd}))
 lens.position.set(carX-.7,30,18.7);roots[3].add(lens)
 const fish=Array.from({length:6},(_,j)=>{
 const m=new T.Mesh(new T.SphereGeometry(.081,10,6).scale(1,.55,2.25),new T.MeshStandardMaterial({color:j%2?0xe46f30:0xffddbd}));roots[1].add(m);return m
 })
 const sceneLight=new T.PointLight(0xffad68,0,6)
 roots[1].parent!.add(sceneLight)
 const lightTargets:Piece[]=[]
 const effects=new Map<string,(v:number)=>void>()
 const cinema=new T.Mesh(new T.PlaneGeometry(6.92,2.55),film.material)
 cinema.position.set(6,1.48,1.175);roots[0].add(cinema)
 const callbacks:Partial<Record<Verb,(t:number)=>void>>={
 dome:shutter,film:film.set,vehicle:t=>{lift.position.y=t*height;const open=Math.max(0,(t-.9)*10);gate.scale.y=Math.max(.01,1-open);gate.position.set(...[s.vehiclePortal.centerM[0],1.38+open*1.38,s.vehiclePortal.centerM[1]] as [number,number,number])},
 carDoor:t=>door.rotation.y=t*1.09,steam:t=>mist.visible=t>.1
 }
 for(const p of pieces){
 const update=fixture(p,bs[p.floor],roots[p.floor])
 solids.push(p.solid)
 if(!p.verb)continue
 const v=p.verb
 if(['lamp','garden','fire','pool','work','film','music','steam'].includes(v))lightTargets.push(p)
 if(v==='fire')effects.set(p.id,update)
 const action=actionFor(p,callbacks[v]??update)
 if(v==='drawer')action.swept=box(p.x,p.z+.36,.53,.49,.53,p.solid.min.y)
 actions.push(action)
 }
 extras(bs)
 roots.forEach((root,i)=>{
 root.add(bs[i].finish('Room finishes'))
 batch(root,pieces.filter(p=>p.floor===i&&!custom[p.model]),loaded,draw)
 })
 let focused:Piece|undefined
 function release(){focused=undefined}
 function commit(a:Action){
 const p=byId.get(a.id)
 if(!p?.verb)return
 const v=p.verb,active=flags[a.id]
 if(v==='note')sound.phrase(p.anchor,active)
 if(v==='photo'||v==='zoom'){focused=p;flags[a.id]=false;note('View locked · Q to return')}
 if(v==='style'){for(const x of pieces)if(x.verb==='style')flags[x.id]=active}
 if(v==='film'&&active&&!document.body.classList.contains('night'))lights()
 if(active&&info[v])note(info[v]!)
 if(v==='style'&&!active)note('Outfit   /   Lagoon linen')
 }
 function frame(camera:T.PerspectiveCamera,feet:T.Vector3,room:string,now:number){
 const sec=now/1000
 if(film.playing)film.frame(now)
 mist.children.forEach((p,j)=>p.position.y=.78+(sec*.4+j*.63)%1.7)
 fish.forEach((m,j)=>{const a=sec*.45+j*1.02;m.position.set(16.68+1.32*Math.cos(a),.092,11.5+1.73*Math.sin(a));m.rotation.y=-a})
 const night=document.body.classList.contains('night')
 sky.visible=lens.visible=(night||focused?.verb==='zoom')&&on('dome')
 sky.rotation.y=Math.sin(sec*.02)*.06
 if(focused){
 const z=focused.verb==='zoom'
 if(z){camera.position.set(33.1,8.7,18.7);camera.lookAt(33.1,36.6,18.7)}
 else{camera.position.copy(focused.anchor);camera.position.y+=.52;camera.lookAt(18.5,2,11.5)}
 }
 const fov=focused?.verb==='zoom'?8:focused?49:73
 if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
 sound.listen(camera.position,camera.getWorldDirection(new V()),room)
 const soundKeys:Partial<Record<Verb,number>>={music:146.83,film:110,shower:188,steam:96,work:75,fire:59,pool:128}
 let nearest=Infinity
 sceneLight.intensity=0
 for(const p of pieces){
 const v=p.verb
 if(!v)continue
 const f=soundKeys[v]
 if(f)sound.source(p.id,p.anchor,f,!!flags[p.id]&&p.floor===level(feet.y)&&feet.distanceTo(p.anchor)<11,v==='music'||v==='film')
 }
 sound.source('television',new V(6,1.5,2.2),130,!!flags['lounge.screen']&&room==='living',true)
 for(const p of lightTargets){
 if(!flags[p.id])continue
 const dist=feet.distanceTo(p.anchor)
 if(dist>=nearest||dist>12||p.floor!==level(feet.y))continue
 nearest=dist
 sceneLight.position.copy(p.anchor);sceneLight.position.y=p.solid.min.y+2.05
 sceneLight.intensity=p.verb==='film'?9:31
 sceneLight.color.set(p.verb==='film'||p.verb==='work'||p.verb==='pool'?0x76caff:p.verb==='garden'?0x9bffac:0xffae60)
 }
 effects.forEach((fn,key)=>{if(flags[key])fn(1)})
 }
 return {actions,commit,frame,sound,release,stop(){release();sound.suspend();sceneLight.intensity=0},
 get focused(){return !!focused},get outfit(){return on('style')},
 check(a:Action){const v=byId.get(a.id)?.verb;return v?permitted(v,on):''},
 verb(a?:Action){return a&&byId.get(a.id)?.verb}}
}
