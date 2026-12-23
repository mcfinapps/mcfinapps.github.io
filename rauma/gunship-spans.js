// Damage state and deck replacement are isolated to the game. A broken
// span is split into two banks and a dropping middle section. The ordinary
// map and the renderer’s source vertex/index buffers stay intact.
;(function(G){
'use strict'
const T=THREE,V=T.Vector3,{clamp}=T.MathUtils
const {abs,min,max,sin,cos,hypot}=Math
function projection(b,p){return (p.x-b.center[0])*b.cos+(p.y-b.center[1])*b.sin}
function descriptor(m){
 const d=m.userData
 if(d.crossing)return d.crossing
 // The two curved freight yard footbridges have no single straight axis.
 // Use the dominant deck direction and the local height at the break.
 const g=m.geometry
 if(!g.boundingBox)g.computeBoundingBox()
 const p=g.attributes.position,c=g.boundingBox.getCenter(new V())
 let xx=0,yy=0,xy=0
 for(let j=0;j<p.count;j++){
  const x=p.getX(j)-c.x,y=p.getY(j)-c.y
  xx+=x*x;xy+=x*y;yy+=y*y
 }
 const a=.5*Math.atan2(2*xy,xx-yy)
 c.z=g.boundingBox.max.z-1
 const s=g.boundingBox.getSize(new V())
 return {center:c.toArray(),angle:a,L:hypot(s.x,s.y),w:2,z:c.z}
}
function split(b,animated){
 const {mesh,cut,gap}=b,src=mesh.geometry,attrs=src.attributes,index=src.index?.array
 const keys=Object.keys(attrs),size=keys.reduce((s,k)=>s+attrs[k].itemSize,0)
 const out=[[],[],[]],pt=new V()
 const at=i=>{
  const j=index?index[i]:i
  pt.fromBufferAttribute(attrs.position,j)
  const v=[projection(b,pt)-cut]
  for(const name of keys){
   const a=attrs[name]
   for(let p=0;p<a.itemSize;p++)v.push(a.array[j*a.itemSize+p])
  }
  return v
 }
 // Clip triangles in deck coordinates. This also splits long quads that
 // would otherwise remain suspended across the breach at their endpoints.
 function clip(poly,k,s){
  if(!poly.length)return []
  const a=[]
  let v=poly.at(-1),d=(v[0]-k)*s
  for(const w of poly){
   const e=(w[0]-k)*s
   if((d<0)!==(e<0)){
    const t=d/(d-e);a.push(v.map((x,j)=>x+(w[j]-x)*t))
   }
   if(e>=0)a.push(w)
   v=w;d=e
  }
  return a
 }
 function add(idx,poly){
  for(let j=2;j<poly.length;j++)out[idx].push(poly[0],poly[j-1],poly[j])
 }
 const count=index?.length||attrs.position.count
 // Bridge lanterns stay on the original end abutments and retain their
 // individual hit boxes. Don't bake a second copy into the rubble.
 const poles=mesh.userData.looseProps
 for(let j=0;j<count;j+=3){
  if(poles?.length&&j===poles[0][0]){j=poles.at(-1)[1]-3;continue}
  const tri=[at(j),at(j+1),at(j+2)]
  add(0,clip(tri,-gap,-1));add(0,clip(tri,gap,1))
  if(animated){
   const middle=clip(clip(tri,-gap,1),gap,-1)
   add(1,clip(middle,0,-1));add(2,clip(middle,0,1))
  }
 }
 const pieces=[]
 for(let i=0;i<out.length;i++){
  const list=out[i]
  if(!list.length)continue
  let offset=1
  const g=new T.BufferGeometry()
  for(const name of keys){
   const a=attrs[name],n=a.itemSize,bytes=new a.array.constructor(list.length*n)
   for(let j=0;j<list.length;j++){
    const v=list[j],r=j*n,f=clamp(1-(abs(v[0])-gap)/min(5.5,gap),0,1)
    for(let k=0;k<n;k++)bytes[r+k]=v[offset+k]
    if(!i&&f>0){
     if(name==='position'){
      const jag=.5+.5*sin(bytes[r]*11.38+bytes[r+1]*7.47)
      bytes[r+2]-=f*f*(.46+.76*jag)
      bytes[r]+=b.cos*f*.3*jag;bytes[r+1]+=b.sin*f*.3*jag
     }else if(name==='color')for(let k=0;k<min(n,3);k++)bytes[r+k]*=1-.78*f
    }
   }
   offset+=n;g.setAttribute(name,new T.BufferAttribute(bytes,n,a.normalized))
  }
  if(offset!==size+1)throw Error('Bridge layout')
  const m=new T.Mesh(g,mesh.material)
  m.castShadow=mesh.castShadow;m.receiveShadow=true;m.name='Fractured span'
  if(i){
   const pivot=new V().fromArray(b.center).addScaledVector(new V(b.cos,b.sin,0),cut+(i===1?-1:1)*gap)
   g.translate(-pivot.x,-pivot.y,-pivot.z)
   m.position.copy(pivot);m.userData.start=pivot
  }else m.userData.brokenDeck=true
  pieces[i]=m
 }
 return pieces
}
G.spans=function(game){
 const {env,world,fx}=game,registry=new Map(),moving=new Set()
 let ready=false
 function restore(b){
  for(const o of b.pieces||[])if(o){o.removeFromParent();o.geometry.dispose()}
  b.pieces=null;b.loss=0;b.broken=false
  b.mesh.geometry.setDrawRange(b.start,b.count)
  b.mesh.userData.severed=false
 }
 function breakApart(b,state,animate){
  const {mesh}=b
  b.cut=state.cut;b.gap=state.gap;b.broken=true
  b.pieces=split(b,animate)
  mesh.userData.severed=true
  const poles=mesh.userData.looseProps
  if(poles?.length)mesh.geometry.setDrawRange(poles[0][0],poles.at(-1)[1]-poles[0][0])
  else mesh.geometry.setDrawRange(0,0)
  world.sever(mesh)
  for(const o of b.pieces)if(o){
   env.scene.add(o)
   if(o.userData.brokenDeck)world.track(o)
  }
  env.renderer.shadowMap.needsUpdate=true
  if(animate){
   b.age=0;moving.add(b)
   if(!game.practice)(game.route?.paths||game.swarm.nav)?.refresh(b)
  }
 }
 function load(b){
  const state=world.records.rows.get('s'+b.id)
  if(!state)return
  b.loss=state.loss
  if(b.loss>=1&&!b.broken)breakApart(b,state,false)
 }
 function track(mesh){
  const id=mesh?.userData?.bridge
  if(!id||registry.get(id)?.mesh===mesh)return
  const d=descriptor(mesh),range=mesh.geometry.drawRange
  const b={...d,id,mesh,start:range.start,count:range.count,cos:cos(d.angle),sin:sin(d.angle),
   broken:false,loss:0,rounds:d.wood?1:d.L>64||d.w>=8?4:d.L>24||d.w>4?3:2}
  registry.set(id,b)
  if(ready)load(b)
  mesh.geometry.addEventListener('dispose',()=>{
   moving.delete(b)
   if(registry.get(id)===b)registry.delete(id)
   restore(b)
  })
 }
 env.scene.children.slice().forEach(track)
 world.ready.then(()=>{ready=true;for(const b of registry.values())load(b)})
 function impact(hit,i,wpn){
  if(!hit.bridge||!i)return
  const b=registry.get(hit.bridge)
  if(!b||b.broken)return
  // Three starter cannon hits, two HE/VHE hits, or one heavy hit.
  const power=wpn?.damage??1
  const delta=b.wood?(i===2?1:power*.5):power/(b.rounds*(i===2?1:5))
  b.loss=Math.min(1,b.loss+delta+1e-6)
  const limit=b.L*.26,cut=clamp(projection(b,hit.p),-limit,limit),gap=Math.min(14,b.L*.225)
  const state={key:'s'+b.id,loss:b.loss,cut,gap}
  world.records.put(state)
  fx.scatter(game,hit.p,b.wood?'wood':'concrete',i,b.loss>=1,b.angle)
  if(b.loss<1)return b
  breakApart(b,state,true)
  game.stats.bridges++
  game.groundSound(hit.p,'fracture',b.wood?'bridge_wood':'bridge_heavy',game.pan(hit.p),true)
  game.swarm.radio.call('bridge')
  const p=hit.p.clone()
  for(let j=0;j<22;j++){
   const a=Math.random()*6.28,r=2+Math.random()*9
   fx.emit(3,p,r*cos(a),r*sin(a),Math.random()*12,.34+Math.random()*.37,.91,25,.89)
  }
  return b
 }
 function step(dt){
  for(const b of moving){
   b.age+=dt
   const c=new V().fromArray(b.center).addScaledVector(new V(b.cos,b.sin,0),b.cut)
   // Each half rotates about its surviving bank before the connection tears.
   for(let j=1;j<=2;j++){
    const m=b.pieces[j]
    if(!m)continue
    const side=j===1?1:-1,t=max(0,b.age-(j===1?0:.075))
    const turn=side*min(1.37,7*t*t/max(1,b.gap)**.5)
    m.quaternion.setFromAxisAngle(new V(-b.sin,b.cos,0),turn)
    m.position.z=m.userData.start.z-9*max(0,t-.24)**2
   }
   if(b.age>=1.55){
    for(const m of b.pieces.splice(1))if(m){m.removeFromParent();m.geometry.dispose()}
    moving.delete(b)
    env.renderer.shadowMap.needsUpdate=true
   }else if(!b.splash&&c.z-b.gap*sin(min(1.37,7*b.age*b.age/max(1,b.gap)**.5))-9*max(0,b.age-.24)**2<=game.ice.surface(c.x,c.y)){
    b.splash=true
    const p=c.clone();p.z=game.ice.surface(c.x,c.y)
    if(world.wet(c.x,c.y)){
     fx.burst(p,min(b.w+2,7),true)
     game.groundSound(p,'hit',1,true,game.pan(p),.41)
    }else fx.emit(0,p,0,0,2,6,2.1,0,.8)
   }
  }
 }
 function repair(){
  moving.clear()
  for(const b of registry.values())if(b.loss){restore(b);b.splash=false}
 }
 return {material:id=>registry.get(id)?.wood?'wood':'road',get all(){return Array.from(registry.values())},track,impact,step,repair}
}
})(window.Nightfall ||= {})
