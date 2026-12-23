// Damage to individual survey trees. Keep the master planting immutable.
// A district streaming in can change the order within a stand. Save the
// root coordinates, never the temporary instance or the array offset.
;(function(G){
'use strict'
const {min,max,sin,cos,hypot,atan2,round}=Math
const V=THREE.Vector3
const key=(a,k)=>round(a[k]*64)+1048576*round(a[k+1]*64)
const prefix='stand:'
G.timber=function(game,groves){
 const {world,fx,env}=game
 const patches=new Map(),moving=new Set(),fires=new Set()
 const spark=new V(),origin=new V()
 let clock=0,audible=false
 function cell(id,a){
  const patch=patches.get(id)
  if(!patch)return
  if(patch.source!==a){
   patch.source=a
   patch.slots=new Array(a.length/12)
   for(let k=0;k<a.length;k+=12)patch.slots[k/12]=patch.trees.get(key(a,k))
  }
  return patch.slots
 }
 function save(id){
  const rows=[]
  for(const [at,s] of patches.get(id).trees){
   // Reload a cold, settled wreck even if the player leaves during a fire.
   rows.push([at,s.loss,s.soot,s.bare,s.angle,s.rest,s.length,s.base])
  }
  world.records.put({key:prefix+id,rows})
 }
 function invalidate(){
  groves.invalidate()
  env.renderer.shadowMap.needsUpdate=true
 }
 world.ready.then(()=>{
  for(const record of world.records.rows.values()){
   if(!record.key.startsWith(prefix))continue
   const trees=new Map()
   for(const [at,loss,soot,bare,angle,rest,length,base] of record.rows){
    trees.set(at,{loss,soot,bare,angle,rest,length,base,char:soot,strip:bare,lean:rest})
   }
   patches.set(+record.key.slice(prefix.length),{trees})
  }
  if(patches.size)invalidate()
 })
 function startFire(s,x,y,h,bias,heavy){
  if(fires.has(s)||s.char>.93)return
  s.x=x;s.y=y;s.h=h;s.heavy=heavy
  s.ignition=clock+bias*.41
  s.next=s.ignition
  s.until=s.ignition+min(21,5+h*.53+5*bias)
  s.soot=.97;s.bare=1
  fires.add(s)
 }
 function strike(p,r,force,heat,wave,cover,heavy=false){
  const dirty=new Set()
  let walls,trunk=false
  origin.copy(p);origin.z+=.88
  groves.visit(p.x,p.y,r,(id,a,k,d)=>{
   const x=a[k],y=a[k+1],h=a[k+3],z=a[k+2]
   const high=max(0,p.z-z-h*.77,z-p.z-.75)
   const range=hypot(d,high)
   if(range>=r)return
   const at=key(a,k),bias=(Math.imul(at^Math.floor(at/65536),0x6a09e667)>>>0)/4294967296
   const dir=atan2(y-p.y,x-p.x)
   if(cover){
    if(cover({x,y}))return
   }else if(d>2&&r>4){
    walls??=world.streetWalls(origin)
    if(walls(origin,dir,d,.04)<d)return
   }
   const exposure=1-range/r
   const impulse=force*exposure/(.77+min(.51,h*.021)+.24*bias)
   const ignite=heat&&exposure>.055+.19*bias
   if(impulse<.09&&!ignite)return
   let patch=patches.get(id)
   if(!patch)patches.set(id,patch={trees:new Map()})
   let s=patch.trees.get(at)
   if(!s){
    s={loss:0,char:0,strip:0,soot:0,bare:0,angle:0,lean:0,rest:0,length:1,base:z}
    patch.trees.set(at,s)
    if(patch.source===a)patch.slots[k/12]=s
   }
   if(d<1.15&&!s.rest)trunk=true
   s.base=world.floor(x,y)
   s.loss=min(1,s.loss+impulse)
   const shattered=!wave&&impulse>2.65
   if(!s.rest&&s.loss>=1){
    s.angle=dir+(bias-.5)*.81
    // A trunk catches on a wall or breaks short at the crater lip.
    const dx=cos(s.angle),dy=sin(s.angle)
    if(!walls)walls=world.streetWalls(origin)
    spark.set(x,y,s.base+1.05)
    s.length=shattered?.23+.28*bias:max(.24,walls(spark,s.angle,h,.28)/h)
    const span=h*s.length
    const rise=world.floor(x+dx*span,y+dy*span)-s.base+min(.94,.18+.14*a[k+4])
    s.rest=1.556-Math.asin(max(-.5,min(.61,rise/span)))
    s.fall=clock+.04+.008*d
    s.duration=shattered?.31+.26*bias:.49+.041*h+.24*bias
    moving.add(s)
   }
   if(!fires.has(s)){
    s.char=s.soot=max(s.soot,min(wave?.12:.87,impulse*(wave?.035:.28)))
    s.strip=s.bare=max(s.bare,shattered?1:min(.86,(s.rest?.56:.4)*s.loss+.09*impulse))
    if(ignite||!wave&&impulse>2.26&&bias>.44)startFire(s,x,y,h,bias,heavy)
   }
   dirty.add(id)
  })
  for(const id of dirty)save(id)
  if(dirty.size)invalidate()
  return trunk
 }
 function blast(hit,i,w){
  if(hit.water||hit.air)return
  const fire=w.round==='ember',wave=w.round==='wave'
  // Several rotary hits splinter a trunk. Concussion fells a wider
  // stand and incendiaries go up the crown without a large impulse.
  const force=fire?.48:wave?2.45:i===2?3.9:i===1?2.85:.47
  return strike(hit.p,w.radius,force,fire,wave,null,i===2)
 }
 function fuel(p,r,covered){strike(p,r,1.72,true,false,covered)}
 function step(dt){
  clock+=dt;audible=false
  if(!moving.size&&!fires.size)return
  let dirty=false
  for(const s of moving){
   const t=(clock-s.fall)/s.duration
   if(t<0)continue
   const x=min(1,t)
   // Accelerate under gravity and bounce once on landing.
   const bounce=t>1&&t<1.24?.056*sin((t-1)*Math.PI/.24):0
   s.lean=s.rest*(.17*x+.83*x*x-bounce)
   if(t>=1.24)moving.delete(s)
   dirty=true
  }
  // Fire shares the game's particle pool. Budget emissions independently
  // of the size of the stand so tanks beside a forest cannot flood it.
  let budget=env.display.setup.effects==='low'?2:5
  for(const s of fires){
   if(clock>=s.until){
    s.char=s.soot;s.strip=s.bare;fires.delete(s);dirty=true;continue
   }
   const close=(s.x-game.focus.x)**2+(s.y-game.focus.y)**2<=700**2
   if(close&&s.ignition<=clock)audible=true
   // Follow the tree as it tips. Keep the reflected light at ground level.
   let bed=s.heavy&&close&&clock>=s.ignition&&fx.firebed
   if(bed){
    const len=s.h*s.length*sin(s.lean),dx=cos(s.angle),dy=sin(s.angle)
    const heat=min(1,(clock-s.ignition)*3,(s.until-clock)*.39)
    spark.set(s.x+.48*len*dx,s.y+.48*len*dy,s.base+.23)
    bed=bed(spark,min(2.4,.85+s.h*.082),s.angle,len*.36,heat)!==false
   }
   if(s.next>clock)continue
   const age=clock-s.ignition
   const burn=min(1,age/(s.until-s.ignition)*2.1)
   if(s.char<s.soot||s.strip<s.bare){
    s.char=max(s.char,s.soot*min(1,burn*1.6));s.strip=max(s.strip,s.bare*burn)
    dirty=true
   }
   if(!close){s.next=clock+.33;continue}
   if(!budget)continue
   budget--
   const u=Math.random(),lift=min(1,age*.47)
   const d=s.length*s.h*(.08+(.35+u*.48)*lift),tip=d*sin(s.lean)
   spark.set(s.x+cos(s.angle)*tip+.94*(u-.5),s.y+sin(s.angle)*tip+(Math.random()-.5),s.base+max(.17,d*cos(s.lean)))
   const glow=min(1,(s.until-clock)*.39)
   const size=min(2.27,.64+s.h*.088)*(.75+u*.6)
   if(!bed)fx.emit(25,spark,.7,.38,2.4+u*1.9,size,.71+u*.48,1.1,1.36*glow)
   if(u>.46)fx.emit(0,spark,1.56,1.12,2+u*1.8,size*1.11,2.96,0,.54*glow)
   if(u<.27)fx.emit(2,spark,.93,1.26,4+u*7,.081,.87,4,1.32*glow)
   s.next=clock+.09+u*.11
  }
  if(dirty)invalidate()
 }
 function settle(){
  for(const s of fires){s.char=s.soot;s.strip=s.bare}
  for(const s of moving)s.lean=s.rest
  if(fires.size||moving.size)invalidate()
  moving.clear();fires.clear();audible=false
 }
 function repair(){settle();patches.clear();invalidate()}
 const api={cell,blast,fuel,step,settle,repair,get burning(){return audible}}
 groves.bindDamage(api)
 return api
}
})(window.Nightfall ||= {})
