import * as T from 'three'
function surface(color:number,roughness=.78,metalness=0,opacity=1){
return new T.MeshStandardMaterial({color,roughness,metalness,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide})
}
export const mat={
 stone:surface(0xe2cba8),wall:surface(0xffefd6),trim:surface(0xb59b79),floor:surface(0xe6d5b9),ceiling:surface(0xfff4da),
 teak:surface(0x99502a),oak:surface(0xc6854d),bronze:surface(0x392f27,.36,.65),gold:surface(0xd9a65d,.32,.62),
 glass:surface(0x82c6cc,.11,.24,.32),deck:surface(0x66c5cd,.19,.2,.65),water:surface(0x238b93,.16,.32,.9),
 grass:surface(0x71874b),deep:surface(0x244c33),leaf:surface(0x568036),lime:surface(0x98aa45),road:surface(0x666563),soil:surface(0x4c3725),paving:surface(0xc3b297),
 glow:new T.MeshStandardMaterial({color:0xffd696,emissive:0xffa346,emissiveIntensity:.5})
}
export type Finish=keyof typeof mat
export function textures(){
 let seed=314
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(const key of ['stone','teak','oak','floor','grass','water','paving'] as const){
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d')!
 ctx.fillStyle='#faf8f4';ctx.fillRect(0,0,512,512)
 const wood=key==='teak'||key==='oak'
 for(let i=0;i<26000;i++){
 ctx.fillStyle='rgba(63,35,12,'+rand()*(wood?.15:.09)+')'
 ctx.fillRect(rand()*512,rand()*512,wood?2:rand()*6,wood?rand()*110:rand()*4)
 }
 if(key==='floor'||key==='paving'||wood){
 ctx.fillStyle='#0003'
 for(let i=0;i<512;i+=wood?32:256)ctx.fillRect(i,0,1.5,512)
 if(!wood)for(let i=0;i<512;i+=256)ctx.fillRect(0,i,512,1.5)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 mat[key].map=map
 if(key==='water'){mat.water.bumpMap=map;mat.water.bumpScale=.18}
 }
}

