import { Vector3 as V } from 'three'
import {floors} from '../world/structure'
import {s,h,cx,cz,R,mid,W,D,type Rect} from '../world/plan'
import {datum,level,links,lx,lz} from '../navigation/links'
import {names,Transit} from '../navigation/transit'
import {$} from './ui'
import './map.css'
const units=20
const rect=([x,z,w,d]:Rect,color:string,stroke='none')=>'<rect x="'+x+'" y="'+z+'" width="'+w+'" height="'+d+'" fill="'+color+'" stroke="'+stroke+'" stroke-width=".09"/>'
const label=(x:number,z:number,name:string,size=.69)=>'<text x="'+x+'" y="'+z+'" text-anchor="middle" dominant-baseline="middle" font-size="'+size+'" fill="#21483e">'+name.replaceAll('&','&amp;')+'</text>'
function layout(i:number,state:Transit){
 const floor=floors[i]
 let svg=rect([0,0,W,D],'#f6f0de','#254338')
 if(i===1)svg+=rect([15,23,4,3.8],'#c8b48c')
 for(const r of floor.rooms){
 const [x,z]=mid(r.rectM)
 svg+=rect(r.rectM,r.nonWalkable?'#a8b3ae':r.openDeck?'#c1d5b7':r.category==='service'?'#d0d6cf':'#e7ddc7','#668174')
 const short=r.name.split(' /')[0]
 svg+=label(x,z,r.rectM[2]<4?'LIFT':short,Math.min(.77,1.42*r.rectM[2]/short.length))
 for(const p of r.portals){
 const [a,b]=p.centerM
 const along=Math.abs(b-r.rectM[1])<.001||Math.abs(b-r.rectM[1]-r.rectM[3])<.001
 svg+=rect(along?[a-p.widthM/2,b-.093,p.widthM,.186]:[a-.093,b-p.widthM/2,.186,p.widthM],'#208267')
 }
 }
 svg+='<circle cx="'+cx+'" cy="'+cz+'" r="'+R+'" fill="#adcac8" stroke="#668174" stroke-width=".12"/>'
 if(i<3){
 svg+=rect(h.landingsRectM,'#bc8b55')
 svg+='<circle cx="'+h.centerM[0]+'" cy="'+h.centerM[1]+'" r="1.72" fill="#dbc29f"/>'
 for(let j=0;j<16;j++)svg+='<path stroke="#866640" stroke-width=".075" d="M'+h.centerM.join(' ')+' l'+Math.cos(j*.393)*1.7+' '+Math.sin(j*.393)*1.7+'"/>'
 if(i===2)svg+=rect(s.upperBridgeRectM,'#e6f7f1','#528b8c')
 if(i===state.car)svg+=rect([lx-.4,lz+.34,.8,.49],'#b37225')
 }else svg+=label(cx,cz,'Oculus')
 links.forEach((l,j)=>{
 if(![l.low,l.high].includes(datum(i))||!j&&!state.access)return
 svg+=rect(l.rect,state.gates[j]?'#dfbd84':'#d3a291')
 for(let n=0;n<8;n++)svg+=rect([l.x+.22,l.z+.23+n*l.run/8,l.w-.44,.05],'#795d47')
 })
 return svg
}
export function minimap(hud:HTMLElement,state:Transit,p:V,travel:(v:V)=>string){
 const panel=document.createElement('section')
 panel.id='locator'
 panel.innerHTML='<header><strong id="mapTitle"></strong><span> N ↑</span></header><div id="levelsMenu"></div><svg id="planMap" viewBox="0 0 760 552" aria-label="Floor map"><g transform="translate(10 9) scale(20)"><g id="blueprint"></g><path id="trail"/><circle id="pin" r=".35"/><g id="here"><circle r="1.04" fill="#195442" stroke="#fff" stroke-width=".2"/><path fill="white" d="M0 -.78 L.55 .5 0 .26 -.55 .5Z"/></g></g></svg><div id="mapText"></div><div id="mapHint">Tab &nbsp; · &nbsp; Expand map</div>'
 hud.append(panel)
 let selected=1,stamp='',open=false
 const svg=panel.querySelector('svg')!
 const buttons=names.map((name,i)=>{
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>{selected=i;help();paint()}
 $('levelsMenu').append(b);return b
 })
 function help(){$('mapText').textContent='Select open floor space to walk there. Use E at closed doors, the lift or the hatch.'}
 function paint(){
 const next=[open,selected,state.revision].join()
 if(next===stamp)return
 stamp=next
 $('mapTitle').textContent=open?'Choose a destination':names[selected]+'  /  '+(datum(selected)>0?'+':'')+datum(selected).toFixed(1)+' m'
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(selected===i)))
 $('blueprint').innerHTML=layout(selected,state)
 }
 function toggle(value:boolean){
 open=value;selected=level(p.y);panel.classList.toggle('expanded',open)
 $('mapHint').textContent=open?'Tab  ·  Return to walk':'Tab  ·  Expand map'
 help();paint()
 }
 svg.addEventListener('click',e=>{
 if(!open)return
 const transform=svg.getScreenCTM()
 if(!transform)return
 const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(transform.inverse())
 const error=travel(new V((pt.x-10)/units,datum(selected),(pt.y-9)/units))
 if(error)$('mapText').textContent=error
 })
 return {get open(){return open},toggle,update(yaw:number,path:V[]){
 if(!open)selected=level(p.y)
 paint()
 const here=$('here')
 here.setAttribute('transform','translate('+p.x+' '+p.z+') rotate('+(-yaw*180/Math.PI)+')')
 here.style.display=level(p.y)===selected?'':'none'
 const dest=path.at(-1)
 $('pin').style.display=dest&&level(dest.y)===selected?'':'none'
 if(dest){$('pin').setAttribute('cx',String(dest.x));$('pin').setAttribute('cy',String(dest.z))}
 const coords=[p,...path].filter(v=>level(v.y)===selected)
 $('trail').setAttribute('d',path.length&&coords.length?'M'+coords.map(v=>v.x+' '+v.z).join(' L'):'')
 }}
}
