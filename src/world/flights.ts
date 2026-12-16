import {Batch} from './mesh'
import {type Link} from '../navigation/links'
import {height} from './structure'
import {Vector3 as V} from 'three'
export function flight(batch:Batch,l:Link,top:boolean){
 const {x,z,w,d,mid,turn,run,a,b}=l
 if(!top){
 const n=10,depth=run/n
 for(let i=0;i<n;i++)for(const side of [0,1]){
 const y=(side?2*n-i:i+1)*height/(2*n)
 batch.box('oak',side?b:a,y-.09,z+depth*(i+.5),w/2-.025,.18,depth)
 batch.box('gold',side?b:a,y-.013,z+depth*(i+(side?.975:.025)),w/2-.04,.024,.013)
 }
 batch.box('oak',mid,height/2-.1,turn+.55,w,.2,1.1)
 for(const X of [x,x+w,mid])batch.box('teak',X,height/2,z+(X===mid?run:d)/2,.08,height,X===mid?run:d)
 batch.box('stone',mid,height/2,z+d,w,height,.09)
 batch.box('stone',b,height/2,z,w/2,height,.085)
 for(const [X,low,high] of [[x+.09,0,height/2],[x+w-.09,height,height/2]]){
 batch.beam('gold',new V(X,low+.88,z),new V(X,high+.88,turn),.038)
 }
 }else{
 const tall=l.id==='library',H=tall?3.05:1.06
 for(const X of [x,x+w])batch.box(tall?'teak':'glass',X,H/2,z+d/2,.075,H,d)
 batch.box(tall?'teak':'glass',mid,H/2,z+d,w,H,.075)
 batch.box('teak',a,H/2,z,w/2,H,.08)
 for(const X of [x,x+w])batch.box('gold',X,H,z+d/2,.09,.06,d)
 batch.box('gold',mid,H,z+d,w,.06,.09)
 if(tall)batch.box('teak',b,2.78,z,w/2,.54,.09)
 }
}
