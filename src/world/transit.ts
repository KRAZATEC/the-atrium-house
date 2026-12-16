import * as T from 'three'
import {links,lift,lx,lz,datum} from '../navigation/links'
import {Transit,safe} from '../navigation/transit'
import {Batch} from './mesh'
export function transitModel(roots:T.Group[],state:Transit){
 const [library,roof]=links
 const shelf=new Batch()
 shelf.box('teak',0,1.25,0,library.w/2,2.5,.14)
 for(let j=0;j<6;j++){
 shelf.box('oak',0,j*.405+.08,-.14,library.w/2,.06,.26)
 for(let k=0;k<13;k++){
 const u=(k-6)*.102
 shelf.box((j+k)%3===0?'deep':k%2?'teak':'trim',u,j*.405+.245,-.14,.094,.27+(k*j%4)*.027,.17)
 shelf.box('gold',u,j*.405+.16,-.23,.088,.014,.012)
 }
 }
 const rack=shelf.finish('Library passage')
 roots[1].add(rack)
 const lid=new Batch()
 lid.box('teak',0,-.05,0,roof.w,.09,roof.d)
 for(let j=-6;j<=6;j++)lid.box('bronze',j*.23,-.003,0,.025,.01,roof.d)
 lid.box('gold',.8,.01,-roof.d/2+.19,.45,.035,.06)
 const hatch=lid.finish('Roof hatch')
 roots[3].add(hatch)
 const vault=new Batch()
 vault.box('bronze',safe.centerM[0],1.24,safe.centerM[1],safe.widthM,2.49,.14)
 vault.add('gold',new T.TorusGeometry(.25,.028,8,32).translate(safe.centerM[0],1.2,safe.centerM[1]+.09))
 const lock=vault.finish('Safe door');roots[0].add(lock)
 const car=new Batch()
 car.pad('stone',lift,0,.14)
 car.pad('teak',lift,2.9,.12)
 car.box('gold',lx,1.1,lz+lift[3]-.18,2.35,.05,.09)
 car.box('teak',lx,1.4,lz+lift[3]-.1,2.56,2.8,.1)
 car.box('glow',lx,2.76,lz+1.6,1.92,.035,1.7)
 for(const side of [-1,1]){
 car.box('gold',lx+side*1.04,1.39,lz+lift[3]-.16,.04,2.76,.025)
 car.box('glow',lx+side*1.12,1.39,lz+lift[3]-.16,.04,2.76,.025)
 }
 const cabin=car.finish('Passenger cabin')
 const leaves=roots.slice(0,3).map(root=>[-1,1].map(side=>{
 const batch=new Batch()
 batch.box('bronze',0,1.24,0,.55,2.48,.065)
 batch.box('gold',-side*.224,1.24,0,.025,2.48,.08)
 const door=batch.finish('Landing door')
 root.add(door);return door
 }))
 return ()=>{
 rack.position.set(library.b-state.gates[0]*library.w/2,0,library.z-.13)
 hatch.position.set(roof.mid,-state.gates[1]*.24,roof.z+roof.d/2+state.gates[1]*(roof.d+.1))
 hatch.visible=state.gates[1]<1
 lock.visible=!state.access
 leaves.forEach((pair,i)=>pair.forEach((door,j)=>door.position.set(lx+(j?1:-1)*(.275+state.doors[i]*.575),0,lz)))
 const parent=state.ride?.from??state.car
 if(cabin.parent!==roots[parent])roots[parent].add(cabin)
 cabin.position.y=state.y-datum(parent)
 }
}
