// Sealed yard vessels are slices of the shared district mesh. A rupture
// writes only that slice. Its cold silhouette survives a flight or a reload.
;(function(G){
'use strict'
const V=THREE.Vector3,{clamp}=THREE.MathUtils
G.tanks=function(records,renderer,{snapshot,changed,addMark,streetWalls,scorch}){
 const units=new Map(),queue=new Map()
 let clock=0,after=0,fall=null
 function bind(part,spec,loaded){
  const k=clamp(Math.cbrt(spec.r*spec.r*spec.h)/14,.3,1.52)
  const unit={...spec,key:'tank:'+spec.id,part,k,radius:14+26*k,
   armour:spec.stack?8:2+(k>.43)+(k>1),marks:[],down:false}
  part.layer='tank';part.tank=unit
  units.set(unit.key,unit)
  if(loaded)read(unit)
 }
 function fold(u){
  const a=u.part
  snapshot(a)
  const {color:c,kind,position:p}=a.attrs,src=a.original
  a.patch?.clear()
  // Keep the plinth, crumple the rim and sag the cap inward. Every
  // duplicate of a rim vertex uses the same phase, including the seam.
  for(let i=a.first,j=0;i<a.last;i++,j+=3){
   const x=src.position[j],y=src.position[j+1],h=src.position[j+2]-u.z
   const dx=x-u.x,dy=y-u.y,t=Math.atan2(dy,dx)
   const radial=Math.min(1,Math.hypot(dx,dy)/u.r)
   const buckle=.5+.24*Math.sin(t*5+u.id)+.19*Math.sin(t*9-u.id)+.07*Math.cos(t*2)
   const rim=(.55+.48*u.k+1.6*buckle)*radial
   const f=Math.min(1,Math.max(0,h/u.h)),scale=1+(buckle-.74)*.19*f
   p.setXYZ(i,u.x+dx*scale,u.y+dy*scale,u.z+(h<.21?h:.21+rim*f))
   const shade=h<.3?.095:.023+radial*(.034+buckle*.115)
   if(c)for(let k=0;k<3;k++)c.array[i*3+k]=src.color[j+k]*shade*(1-k*.19)
   kind?.setX(i,0)
  }
  u.down=true;u.marks=[];a.pages=null
  changed(a);renderer.shadowMap.needsUpdate=true
 }
 function read(u){
  const row=records.rows.get(u.key)
  if(!row)return
  if(row.down){if(!u.down)fold(u);return}
  u.marks=row.marks||[];u.part.patch?.clear()
  for(const m of u.marks)addMark(u.part,m)
 }
 function neighbours(u,p){
  const from=p.clone();from.z=u.z+2.6
  let clear
  for(const v of units.values()){
   if(v.stack||u===v||v.down||Math.abs(v.z-u.z)>6)continue
   const dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy),gap=Math.max(0,d-u.r-v.r)
   if(gap>3.1+u.k*6.4)continue
   const reach=d-v.r*.85
   clear??=streetWalls(from)
   if(clear(from,Math.atan2(dy,dx),reach,.15)<reach)continue
   const at=clock+.32+.04*gap+.22*(v.id%17)/17
   if((queue.get(v.key)??Infinity)>at)queue.set(v.key,at)
  }
 }
 function detonate(u,game,chain){
  queue.delete(u.key)
  if(u.down)return
  game.journal?.learn('city-fire')
  const p=new V(u.x,u.y,u.z+1.1)
  fold(u)
  records.put({key:u.key,down:true})
  neighbours(u,p)
  const clear=streetWalls(p),r=u.radius
  const covered=pos=>{
   const dx=pos.x-u.x,dy=pos.y-u.y,range=Math.hypot(dx,dy)
   return clear(p,Math.atan2(dy,dx),range,.1)<range
  }
  // Heat scorches exposed walls and occupants. This is a separate
  // event from the shell, without a projectile crater or fragmentation.
  scorch(p,r)
  game.swarm.fuel(p,r,covered)
  game.timber?.fuel(p,r,covered)
  if(chain||Math.random()<.5)game.swarm.radio?.field?.(chain?'chain':'tank')
  game.fx.fuel(p,u,chain)
  game.groundSound(p,'fuel',game.pan(p),u.k,chain)
  game.hitConfirm=.23
  after=Math.max(after,clock+.65)
 }
 // The concrete stack implodes into a short broken stump. Never feed
 // it into the fuel chain or touch the conveyor in the same mesh.
 function settleStack(){
  if(!fall)return
  fold(fall.u);fall=null
 }
 function breakStack(u,game,p){
  snapshot(u.part);u.part.patch?.clear()
  u.down=true;u.marks=[]
  records.put({key:u.key,down:true})
  fall={u,start:clock}
  after=Math.max(after,clock+2.3)
  game.fx.collapse(p)
  game.groundSound(p,'fracture','building_collapse',game.pan(p))
  game.hitConfirm=.23
 }
 function sink(game){
  const {u,start}=fall,a=u.part,src=a.original.position
  const f=Math.min(1,(clock-start)/2.3),sink=(u.h-2)*f*f
  for(let i=a.first,j=0;i<a.last;i++,j+=3){
   const z=src[j+2],h=Math.max(0,z-u.z)
   a.attrs.position.setZ(i,z-Math.min(sink,h*.98))
  }
  a.pages=null;changed(a);renderer.shadowMap.needsUpdate=true
  if(f===1){
   game.fx.collapse(new V(u.x,u.y,u.z+1))
   settleStack()
  }
 }
 function hit(contact,weapon,game){
  const u=units.get(contact.tank)
  if(!u)return false
  // Rounds already in flight must not relight an empty vessel.
  if(u.down){
   game.groundSound(contact.p,'hit',0,false,game.pan(contact.p))
   return true
  }
  const count=u.marks.length+1
  if(u.stack?(weapon===2||weapon===1&&count>=2||count>=u.armour):(weapon||count>=u.armour)){
   if(u.stack)breakStack(u,game,contact.p)
   else detonate(u,game,false)
  }
  else{
   const mark={p:contact.p.toArray(),n:contact.n.toArray(),r:1.75,spin:Math.random()*6.28}
   u.marks.push(mark);records.put({key:u.key,marks:u.marks.slice()})
   addMark(u.part,mark)
   game.fx.emit(5,contact.p,0,0,2,3.8,.14,0,.92)
   game.groundSound(contact.p,'hit',0,false,game.pan(contact.p))
   game.hitConfirm=.13
  }
  return true
 }
 function step(dt,game){
  if(!(dt>0))return
  clock+=dt
  if(fall)sink(game)
  if(!queue.size)return
  // Stagger members of a dense group, even after a slow frame.
  let at=Infinity,key
  for(const [id,due] of queue)if(due<at){key=id;at=due}
  if(at>clock)return
  const u=units.get(key)
  queue.delete(key)
  if(u&&!u.down)detonate(u,game,true)
  for(const [id,due] of queue)if(due<clock+.17)queue.set(id,clock+.17)
 }
 function stop(){settleStack();queue.clear();after=clock}
 function reset(){
  stop()
  for(const u of units.values()){u.down=false;u.marks=[];u.part.pages=null}
 }
 return {units,bind,read,hit,step,reset,stop,get pending(){return queue.size>0||clock<after},
  drop(u){if(units.get(u.key)===u)units.delete(u.key)}}
}
})(window.Nightfall ||= {})
